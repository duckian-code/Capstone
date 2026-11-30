import { useEffect, useState } from "react";
import { openUrl } from "@tauri-apps/plugin-opener";
import { dal } from "../../data/dal";
import type { DictionaryResult } from "../../data/models/dictionary-types";
import { LANGUAGE_OPTIONS } from "../../data/models/onboarding-types";
import { parseCommandError } from "../../services/command-error";
import { tutorialAction, tutorialBusy } from "../../services/tutorial";

interface PanelProps {
    word: string;
    language: string;
}

type LookupState =
    | { status: "loading" }
    | { status: "error"; message: string }
    | { status: "ready"; result: DictionaryResult };

export function TargetDictionaryResult({ word, language }: PanelProps) {
    const [state, setState] = useState<LookupState>({ status: "loading" });
    const [attempt, setAttempt] = useState(0);
    const [linkError, setLinkError] = useState<string | null>(null);

    useEffect(() => {
        let cancelled = false;

        setState({ status: "loading" });

        const done = tutorialAction("translation");
        const release = tutorialBusy();
        void dal.dictionary.lookup(word, language)
            .then((result) => {
                if (!cancelled) {
                    setState({ status: "ready", result });
                    if (result.meanings.length) done();
                }
            })
            .catch((error: unknown) => {
                if (!cancelled) {
                    setState({
                        status: "error",
                        message: parseCommandError(error).message,
                    });
                }
            }).finally(release);

        // ignore responses after closing or switching the selected word
        return () => {
            cancelled = true;
        };
    }, [word, language, attempt]);

    const languageOption = LANGUAGE_OPTIONS.find(
        (option) => option.value === language,
    );

    const sourceCode = state.status === "ready"
        ? state.result.source_language
        : languageOption?.code;

    const sourceName = languageOption?.label ?? language;

    return (
        <section className="dictionary-result">
            <h2 lang={sourceCode}>
                {word}
            </h2>

            <p className="dictionary-direction">
                {languageOption?.code === "en" ? "English definitions" : `${sourceName} → English`}
            </p>

            {state.status === "loading" && (
                <p role="status">Looking up “{word}”…</p>
            )}

            {state.status === "error" && (
                <div>
                    <p role="alert">{state.message}</p>
                    <button
                        type="button"
                        onClick={() => setAttempt((value) => value + 1)}
                    >
                        Retry lookup
                    </button>
                </div>
            )}

            {state.status === "ready" && (
                <>
                    {state.result.meanings.length === 0 ? (
                        <p role="status">
                            No definition was found for this spelling.
                            Try selecting the dictionary form of the word.
                        </p>
                    ) : (
                        <div className="dictionary-meanings">
                            {state.result.meanings.map((meaning, index) => (
                                <section
                                    className="dictionary-meaning"
                                    key={index}
                                    aria-label={`Meaning ${index + 1}`}
                                >
                                    <h3>
                                        {state.result.meanings.length > 1
                                            ? `Meaning ${index + 1}`
                                            : "Translation / meaning"}
                                    </h3>

                                    {meaning.part_of_speech && (
                                        <p className="dictionary-part-of-speech">
                                            {meaning.part_of_speech}
                                        </p>
                                    )}

                                    <p lang="en">{meaning.translation}</p>

                                    <h4>Phrase using this word</h4>

                                    {meaning.phrase ? (
                                        <>
                                            <blockquote lang={sourceCode}>
                                                {meaning.phrase}
                                            </blockquote>

                                            <h4>Phrase translation</h4>

                                            <p lang="en">
                                                {meaning.phrase_translation ??
                                                    "No translation is available for this example."}
                                            </p>
                                        </>
                                    ) : (
                                        <p className="dictionary-muted">
                                            No example phrase is available
                                            for this meaning.
                                        </p>
                                    )}
                                </section>
                            ))}
                        </div>
                    )}

                    <footer className="dictionary-source">
                        <p>Source: Wiktionary, via WiktAPI.</p>

                        <button
                            type="button"
                            onClick={() => {
                                setLinkError(null);

                                void openUrl(state.result.source_url)
                                    .catch((error: unknown) => {
                                        setLinkError(
                                            parseCommandError(error).message,
                                        );
                                    });
                            }}
                        >
                            Open Wiktionary entry
                        </button>

                        {linkError && <p role="alert">{linkError}</p>}
                    </footer>
                </>
            )}
        </section>
    );
}