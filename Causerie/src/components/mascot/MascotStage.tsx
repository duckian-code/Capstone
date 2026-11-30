import type { ReactNode } from "react";
import type {
    ConversationMessage,
    ConversationStatus,
} from "../../data/models/conversation-types.ts";
import { MascotSpeech } from "./MascotSpeech";

interface Props {
    threadId: string;
    status: ConversationStatus;
    message: ConversationMessage | null;
    historyUnavailable: boolean;
    languageCode?: string;
    children: ReactNode;
    compact?: boolean;
}

const statusText: Record<ConversationStatus, string> = {
    idle: "Waiting on input.",
    waiting: "Thinking about your message...",
    responding: "Replying...",
    error: "Something went wrong!",
};

export function MascotStage({
                                threadId,
                                status,
                                message,
                                historyUnavailable,
                                languageCode,
                                children,
                                compact = false,
                            }: Props) {
    return (
        <section className={`cw-stage${compact ? " cw-stage-compact" : ""}`} aria-label="Conversation partner">
            <p className="cw-status" role="status">
                {statusText[status]}
            </p>

            {!compact && <MascotSpeech
                key={threadId}
                message={message}
                status={status}
                unavailable={historyUnavailable}
                languageCode={languageCode}/>}

            <div className="cw-mascot">
                {children}
            </div>
        </section>
    );
}