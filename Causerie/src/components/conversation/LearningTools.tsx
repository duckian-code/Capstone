import { useEffect, useId, useRef } from "react";
import type { ConversationMessage } from "../../data/models/conversation-types";
import { AskDotPanel } from "./AskDotPanel";
import { FeedbackPanel } from "./FeedbackPanel";
import { DictionaryTool } from "../dictionary/DictionaryTool";
import "./learning-tools.css";

export type LearningTool = "ask" | "dictionary" | "feedback";
const TABS: { id: LearningTool; label: string }[] = [
    { id: "ask", label: "Ask Dot" },
    { id: "dictionary", label: "Dictionary" },
    { id: "feedback", label: "Feedback" },
];
interface Props {
    threadId: string;
    language: string;
    disabled: boolean;
    visible: boolean;
    activeTool: LearningTool;
    onToolChange: (tool: LearningTool) => void;
    focusRequest: number;
    feedbackMessage: ConversationMessage | null;
    unreadFeedback: boolean;
    onRead: (messageId: string) => void;
    onClose?: () => void;
}
export function LearningTools({ threadId, language, disabled, visible, activeTool,
    onToolChange, focusRequest, feedbackMessage, unreadFeedback, onRead, onClose }: Props) {
    const id = useId();
    const root = useRef<HTMLElement>(null);
    const handledFocus = useRef(0);

    useEffect(() => {
        if (!visible || !focusRequest || handledFocus.current === focusRequest) return;
        // Run after the mobile screen's own heading-focus effect.
        const frame = requestAnimationFrame(() => {
            handledFocus.current = focusRequest;
            const input = activeTool === "ask"
                ? root.current?.querySelector<HTMLTextAreaElement>('textarea:not(:disabled)') : null;
            const target = input ?? root.current?.querySelector<HTMLButtonElement>(`[data-tool-tab="${activeTool}"]`);
            target?.focus({ preventScroll: true });
        });
        return () => cancelAnimationFrame(frame);
    }, [visible, activeTool, focusRequest]);

    return <section ref={root} className="learning-tools" aria-labelledby={`${id}-heading`} hidden={!visible}>
        <header className="learning-tools-heading">
            <h2 id={`${id}-heading`}>Learning Tools</h2>
            {onClose && <button type="button" aria-label="Close learning tools" onClick={onClose}>×</button>}
        </header>
        <div className="learning-tools-tabs" role="tablist" aria-label="Learning tools">
            {TABS.map((tab, index) => <button key={tab.id} id={`${id}-tab-${tab.id}`} type="button" role="tab"
                data-tool-tab={tab.id} aria-selected={activeTool === tab.id} aria-controls={`${id}-panel-${tab.id}`}
                aria-label={tab.id === "feedback" && unreadFeedback ? "Feedback, new feedback available" : tab.label}
                tabIndex={activeTool === tab.id ? 0 : -1} onClick={() => onToolChange(tab.id)}
                onKeyDown={event => {
                    let next: number | null = null;
                    if (event.key === "ArrowRight") next = (index + 1) % TABS.length;
                    if (event.key === "ArrowLeft") next = (index - 1 + TABS.length) % TABS.length;
                    if (event.key === "Home") next = 0;
                    if (event.key === "End") next = TABS.length - 1;
                    if (next === null) return;
                    event.preventDefault();
                    const tool = TABS[next].id;
                    onToolChange(tool);
                    root.current?.querySelector<HTMLButtonElement>(`[data-tool-tab="${tool}"]`)?.focus();
                }}>
                {tab.label}
                {tab.id === "feedback" && unreadFeedback && <span className="learning-tools-unread" aria-hidden="true" />}
            </button>)}
        </div>
        {TABS.map(tab => <div key={tab.id} id={`${id}-panel-${tab.id}`} className="learning-tool-panel"
            role="tabpanel" aria-labelledby={`${id}-tab-${tab.id}`} hidden={activeTool !== tab.id} tabIndex={0}>
            {tab.id === "ask" && <AskDotPanel key={`${threadId}:${language}`} threadId={threadId} language={language} disabled={disabled} />}
            {tab.id === "dictionary" && <DictionaryTool key={language} />}
            {tab.id === "feedback" && <>
                <p className="cw-muted">Review feedback on a conversation message.</p>
                <FeedbackPanel threadId={threadId} message={feedbackMessage}
                    visible={visible && activeTool === "feedback"} onRead={onRead} />
            </>}
        </div>)}
    </section>;
}
