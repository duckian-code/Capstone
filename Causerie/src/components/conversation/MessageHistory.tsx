import { useLayoutEffect, useRef, useState } from "react";
import type { ConversationMessage, ConversationStatus } from "../../data/models/conversation-types.ts";
import { StickyMessageText } from "../sticky/StickyMessageText.tsx";
import { useStickies } from "../sticky/StickyProvider.tsx";
import type { FeedbackBadges } from "../../services/feedback-state";
import { FeedbackTutorialCue } from "../onboarding/FeedbackTutorialCue.tsx";

interface Props {
    threadId: string;
    prompt: string | null;
    messages: ConversationMessage[];
    selectedMessageId: string | null;
    onSelectMessage: (id: string) => void;
    feedbackBadges: FeedbackBadges;
    visible?: boolean;
    latestAssistantId?: string;
    status?: ConversationStatus;
    languageCode?: string;
    showTail?: boolean;
    pendingUserMessageId?: string;
}

const timeFormat = new Intl.DateTimeFormat(undefined, {
    hour: "2-digit",
    minute: "2-digit"
});

export function MessageHistory({threadId, prompt, messages, selectedMessageId, onSelectMessage, feedbackBadges, visible = true, latestAssistantId, status = "idle", languageCode, showTail = false, pendingUserMessageId}: Props) {
    const containerRef = useRef<HTMLDivElement>(null);
    const followLatest = useRef(true);
    const [awayFromLatest, setAwayFromLatest] = useState(false);
    const { loading: stickiesLoading, error: stickiesError, reload: reloadStickies } = useStickies();


    useLayoutEffect(() => {
        followLatest.current = true;
        setAwayFromLatest(false);
    }, [threadId]);

    useLayoutEffect(() => {
        const container = containerRef.current;
        if (visible && container && followLatest.current) {
            container.scrollTop = container.scrollHeight;
        }
    }, [messages, threadId, visible]);

    useLayoutEffect(() => {
        const container = containerRef.current;
        if (!container || !visible) return;
        const observer = new ResizeObserver(() => {
            if (followLatest.current) container.scrollTop = container.scrollHeight;
            const atBottom = container.scrollHeight - container.scrollTop - container.clientHeight < 64;
            if (atBottom) followLatest.current = true;
            setAwayFromLatest(!atBottom);
        });
        observer.observe(container);
        return () => observer.disconnect();
    }, [visible]);

    const completedReply = showTail && visible && status === "idle"
        ? messages.find(message => message.id === latestAssistantId)?.content ?? ""
        : "";

    return (
        <div className="cw-history-frame">
        <div ref={containerRef}
             className="cw-history"
             role="region"
             aria-label="Message history"
             tabIndex={0}
             lang={languageCode}
             onScroll={(event) => {
                 const element = event.currentTarget;

                 followLatest.current =
                     element.scrollHeight -
                     element.scrollTop -
                     element.clientHeight < 64;
                 setAwayFromLatest(!followLatest.current);
             }}>

            {stickiesLoading && (
                <p className="cw-muted" role="status">
                    Loading stickies…
                </p>
            )}

            {stickiesError && (
                <div className="sticky-load-error">
                    <p role="alert">
                        Could not load stickies: {stickiesError}
                    </p>

                    <button type="button" onClick={reloadStickies}>
                        Retry loading stickies
                    </button>
                </div>
            )}


            {prompt && (
                <blockquote className="cw-thread-prompt">
                    {prompt}
                </blockquote>
            )}

            {messages.length === 0 ? (
                <p className="cw-empty">Start the conversation below!</p>
            ) : (
                <ol className="cw-messages">
                    {messages.map((message) => (
                        <li key={message.id} className={`cw-message cw-message-${message.role}${showTail && message.id === latestAssistantId ? " cw-message-latest" : ""}`}>
                            <article data-tutorial-message={message.id} aria-label={message.role === "user" ? "Your message" : "Dot message"}>
                                <div className="cw-message-meta">
                                    <strong>
                                        {message.role === "user" ? "You" : "Dot"}
                                    </strong>

                                    <time dateTime={message.createdAt}>
                                        {timeFormat.format(new Date(message.createdAt))}
                                    </time>
                                </div>

                                {(message.id === latestAssistantId && status !== "idle") || message.id === pendingUserMessageId ? (
                                    <p className="cw-message-text">{message.content}</p>
                                ) : <StickyMessageText
                                    key={JSON.stringify([message.id, message.content])}
                                    messageId={message.id}
                                    text={message.content}
                                />}
                                    {message.role === "user" && message.id !== pendingUserMessageId && (
                                            <FeedbackTutorialCue
                                                messageId={message.id}
                                                available={!!feedbackBadges[message.id]?.available}
                                                unread={!!feedbackBadges[message.id]?.unread}>
                                                <button
                                                    type="button"
                                                    className="cw-feedback-button"
                                                    data-unread={feedbackBadges[message.id]?.unread || undefined}
                                                    aria-pressed={selectedMessageId === message.id}
                                                    aria-controls="conversation-feedback"
                                                    aria-label={
                                                        feedbackBadges[message.id]?.unread
                                                            ? "View unread feedback for this message"
                                                            : "View feedback for this message"
                                                    }
                                                    onClick={() => onSelectMessage(message.id)}>
                                                    {feedbackBadges[message.id]?.unread
                                                        ? "Feedback · New"
                                                        : "View feedback"}
                                                </button>
                                            </FeedbackTutorialCue>
                                        )}
                            </article>
                        </li>
                    ))}
                </ol>
            )}
        </div>
        {awayFromLatest && visible && <button className="cw-jump-latest" type="button" onClick={() => {
            const container = containerRef.current;
            if (!container) return;
            followLatest.current = true;
            container.scrollTop = container.scrollHeight;
            container.focus({ preventScroll: true });
            setAwayFromLatest(false);
        }}>Jump to latest ↓</button>}
        <span className="mascot-speech-announcement" role="status" aria-live="polite" aria-atomic="true" lang={languageCode}>
            {completedReply}
        </span>
        </div>
    );
}