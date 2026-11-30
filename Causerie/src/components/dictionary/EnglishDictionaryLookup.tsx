import { useEffect, useId, useRef, useState } from "react";
import type { FormEvent } from "react";
import { openUrl } from "@tauri-apps/plugin-opener";
import { lookupEnglishWord } from "../../services/english-dictionary";
import type { EnglishLookup } from "../../services/english-dictionary";
import { parseCommandError } from "../../services/command-error";

export function EnglishDictionaryLookup({ language }: { language: string }) {
    const id = useId();
    const generation = useRef(0);
    const [word, setWord] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [result, setResult] = useState<EnglishLookup | null>(null);

    useEffect(() => () => { generation.current++; }, []);

    async function submit(event: FormEvent) {
        event.preventDefault();

        if (busy || !word.trim()) return;

        const request = ++generation.current;
        setBusy(true);
        setError(null);
        setResult(null);

        try {
            const response = await lookupEnglishWord(word.trim(), language);
            if (request === generation.current) setResult(response);
        } catch (reason) {
            if (request === generation.current) {
                setError(parseCommandError(reason).message);
            }
        } finally {
            if (request === generation.current) setBusy(false);
        }
    }

    return (
        <section className="english-dictionary-lookup">
            <form onSubmit={submit}>
                <label htmlFor={`${id}-word`}>English word</label>
                <div className="english-dictionary-search">
                    <input
                        id={`${id}-word`}
                        value={word}
                        maxLength={100}
                        autoComplete="off"
                        spellCheck={false}
                        required
                        onChange={(event) => {
                            generation.current++;
                            setBusy(false);
                            setResult(null);
                            setError(null);
                            setWord(event.target.value);
                        }}/>
                    <button type="submit" disabled={busy || !word.trim()}>
                        Look up
                    </button>
                </div>
            </form>

            {busy && <p role="status">Looking up “{word.trim()}”…</p>}
            {error && <p role="alert">{error}</p>}

            {result && (
                <>
                    <p role="status">
                        {result.target_locale === "en-US"
                            ? result.translations.length
                                ? `English definitions for “${result.word}”`
                                : "No English definition found. Try another spelling or the base form."
                            : result.translations.length
                                ? `Translations for “${result.word}”`
                                : "No translation found. Try another spelling or the base form of the word."}
                    </p>

                    {result.target_locale === "en-US" && (
                        <p className="english-dictionary-note">
                            English → English keeps the word unchanged and shows its
                            meanings. Dictionary entries may include regional variants.
                        </p>
                    )}

                    {result.target_locale === "es-PR" && (
                        <p className="english-dictionary-note">
                            These are Spanish dictionary translations;
                            regional usage may vary.
                        </p>
                    )}

                    <ol>
                        {result.translations.map((item, index) => (
                            <li key={index}>
                                <strong lang={result.target_locale}>
                                    {item.word}
                                </strong>
                                {item.part_of_speech && (
                                    <span> · {item.part_of_speech}</span>
                                )}
                                {item.sense && <p>{item.sense}</p>}
                                {item.tags.length > 0 && (
                                    <p>{item.tags.join(", ")}</p>
                                )}
                            </li>
                        ))}
                    </ol>

                    <footer>
                        Source: Wiktionary via WiktAPI.
                        <button
                            type="button"
                            onClick={() => {
                                void openUrl(result.source_url).catch(
                                    (reason: unknown) => {
                                        setError(
                                            parseCommandError(reason).message,
                                        );
                                    },
                                );
                            }}>
                            View source
                        </button>
                    </footer>
                </>
            )}
        </section>
    );
}