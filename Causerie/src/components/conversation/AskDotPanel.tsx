import { tutorialAction, tutorialBusy } from "../../services/tutorial";
import { useEffect, useId, useRef, useState } from "react";
import type { FormEvent } from "react";
import { invoke } from "@tauri-apps/api/core";

import { LANGUAGE_OPTIONS } from "../../data/models/onboarding-types";
import { parseCommandError } from "../../services/command-error";

interface Props {
    threadId: string;
    language: string;
    disabled?: boolean;
    onResponse: () => void;
}

export function AskDotPanel({ threadId, language, disabled = false, onResponse }: Props) {
    const inputId = useId();
    const helpId = useId();

    const mounted = useRef(false);
    const inFlight = useRef(false);

    const [shareLastTurn, setShareLastTurn] = useState(false);
    const [question, setQuestion] = useState("");
    const [answer, setAnswer] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [busy, setBusy] = useState(false);

    const languageLabel = LANGUAGE_OPTIONS.find(
        (option) => option.value === language,
    )?.label ?? language;

    useEffect(() => {
        mounted.current = true;

        return () => {
            mounted.current = false;
        };
    }, []);

    async function submit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        const text = question.trim();
        if (!text || text.length > 500 || disabled || inFlight.current) return;

        inFlight.current = true;
        setBusy(true);
        setError(null);
        setAnswer(null);

        const done = tutorialAction("teacher");
        const release = tutorialBusy();
        try {
            const result = await invoke<string>("ask_dot", {
                threadId,
                language,
                question: text,
                shareLastTurn,
            });

            done();
            if (mounted.current) {
                setAnswer(result);
                onResponse();
            }
        } catch (reason: unknown) {
            if (mounted.current) {
                setError(parseCommandError(reason).message);
            }
        } finally {
            release();
            inFlight.current = false;

            if (mounted.current) {
                setBusy(false);
            }
        }
    }

    return (
        <section aria-label="Ask Dot">

            <div className="cw-ask-dot-body">
                <p id={helpId} className="cw-muted">
                    Ask about grammar, vocabulary, pronunciation, or
                    expressions. Dot replies in {languageLabel}.
                    Conversation context is shared only if you select the option below.
                </p>

                <form onSubmit={submit} aria-busy={busy}>
                    <label htmlFor={inputId}>Your question</label>

                    <textarea
                        id={inputId}
                        aria-describedby={helpId}
                        value={question}
                        onChange={(event) => setQuestion(event.target.value)}
                        placeholder="How do I choose between these two words?"
                        rows={3}
                        maxLength={500}
                        required
                        disabled={disabled || busy}
                    />

                    <label className="cw-ask-dot-context">
                        <input type="checkbox" checked={shareLastTurn} disabled={disabled || busy}
                            onChange={event => setShareLastTurn(event.target.checked)} />
                        <span>Ask about this conversation
                            <small>Share only the last completed exchange: your message and Dot’s reply. Select this when your question is about that exchange.</small>
                        </span>
                    </label>

                    <div className="cw-ask-dot-actions">
                        <span className="cw-muted">
                            {question.length}/500
                        </span>

                        <button
                            type="submit"
                            disabled={disabled || busy || !question.trim()}>
                            {busy ? "Asking Dot…" : "Ask Dot"}
                        </button>
                    </div>
                </form>

                {busy && <p role="status">Dot is thinking…</p>}
                {error && <p role="alert">{error}</p>}

                <div aria-live="polite" aria-atomic="true">
                    {answer !== null && (
                        <div className="cw-ask-dot-answer">
                            <strong>Dot</strong>
                            <p>{answer}</p>
                        </div>
                    )}
                </div>
            </div>
        </section>
    );
}