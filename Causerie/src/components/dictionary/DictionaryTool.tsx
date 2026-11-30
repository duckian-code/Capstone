import { useEffect, useId, useState } from "react";
import { LANGUAGE_OPTIONS } from "../../data/models/onboarding-types";
import { useDictionary } from "./DictionaryProvider";
import { EnglishDictionaryLookup } from "./EnglishDictionaryLookup";
import { TargetDictionaryResult } from "./TargetDictionaryResult";

export function DictionaryTool() {
    const { language, request } = useDictionary();
    const id = useId();
    const option = LANGUAGE_OPTIONS.find(item => item.value === language || item.locale === language);
    const english = option?.code === "en";
    const label = option?.label ?? language;
    const [direction, setDirection] = useState("forward");
    const [word, setWord] = useState("");
    const [lookup, setLookup] = useState<{ word: string; id: number } | null>(null);

    useEffect(() => {
        if (!request) return;
        setDirection("reverse");
        setWord(request.word);
        setLookup(previous => ({ word: request.word, id: (previous?.id ?? 0) + 1 }));
    }, [request]);

    return <div className="dictionary-tool">
        <p className="cw-muted">Look up words between your languages. Highlight a conversation word to find its English meaning.</p>
        <div className="dictionary-direction-switch" role="group" aria-label="Lookup direction">
            <div className="dictionary-language">
                <small>{direction === "forward" ? "Source" : "Target"}</small>
                <strong>{direction === "forward" ? "English" : label}</strong>
            </div>
            <button type="button" className="dictionary-swap"
                title="Swap lookup languages"
                aria-label={`Swap lookup direction to ${direction === "forward" ? `${label} to English (target to source)` : `English to ${label} (source to target)`}`}
                onClick={() => setDirection(current => current === "forward" ? "reverse" : "forward")}>
                <span aria-hidden="true">→</span>
            </button>
            <div className="dictionary-language">
                <small>{direction === "forward" ? "Target" : "Source"}</small>
                <strong>{direction === "forward" ? label : "English"}</strong>
            </div>
        </div>
        <span className="mascot-speech-announcement" role="status" aria-live="polite">
            {direction === "forward" ? `Source to target: English to ${label}` : `Target to source: ${label} to English`}
        </span>
        <div className="dictionary-direction-panel" hidden={direction !== "forward"}>
            <EnglishDictionaryLookup language={language} />
        </div>
        <div className="dictionary-direction-panel" hidden={direction !== "reverse"}>
            <form onSubmit={event => {
                event.preventDefault();
                if (word.trim()) setLookup(previous => ({ word: word.trim(), id: (previous?.id ?? 0) + 1 }));
            }}>
                <label htmlFor={`${id}-word`}>{english ? "English" : label} word</label>
                <div className="dictionary-search-row">
                    <input id={`${id}-word`} value={word} required autoComplete="off" spellCheck={false}
                        onChange={event => { setWord(event.target.value); setLookup(null); }} />
                    <button type="submit" disabled={!word.trim()}>Look up</button>
                </div>
            </form>
            {lookup && <TargetDictionaryResult key={lookup.id} word={lookup.word} language={language} />}
        </div>
    </div>;
}
