import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ReactNode, KeyboardEvent } from "react";
import type { ConversationMessage, ConversationStatus, ConversationSummary, LearningContext } from "../../data/models/conversation-types";
import { useNarrowLayout } from "../../hooks/useNarrowLayout";
import { useFeedbackBadges } from "../../hooks/useFeedbackBadges";
import { LANGUAGE_OPTIONS } from "../../data/models/onboarding-types";
import { ThreadSidebar } from "./ThreadSidebar";
import { MascotStage } from "../mascot/MascotStage";
import { MessageComposer } from "./MessageComposer";
import { MessageHistory } from "./MessageHistory";
import { LearningTools, type LearningTool } from "./LearningTools";
import { useDictionary } from "../dictionary/DictionaryProvider";
import { VoiceComposer } from "./VoiceComposer";
import { FeedbackTutorialCue } from "../onboarding/FeedbackTutorialCue";
import { TutorialPanel } from "../onboarding/TutorialPanel";
import "./conversation.css";
import "./workspace-layout.css";

export type MobileView =
    | "threads"
    | "mascot"
    | "history"
    | "feedback";

interface Props {
    userId: string;
    toolsOpen: boolean;
    onToolsOpenChange: (open: boolean) => void;
    threads: ConversationSummary[];
    activeThread: ConversationSummary;
    context: LearningContext;
    messages: ConversationMessage[];
    status: ConversationStatus;
    selectedMessageId: string | null;
    mascot: ReactNode;
    onTeacherResponse: () => void;

    mobileView: MobileView;
    onMobileViewChange: (view: MobileView) => void;
    pendingUserMessageId?: string;

    onSelectThread: (id: string) => void;
    onSelectMessage: (id: string) => void;
    onSend: (text: string) => boolean;

    sendDisabled: boolean;
    navigationDisabled: boolean;

    historyLoading: boolean;
    historyError: string | null;
    onRetryHistory: () => void;

    onCreateThread: () => void;
    onRenameThread: (id: string, title: string) => Promise<void>;
    onDeleteThread: (id: string) => Promise<void>;

    canCancel: boolean;
    cancelling: boolean;
    onCancel: () => Promise<string | null>;

    onVoiceSend: (text: string) => Promise<ConversationMessage>;
}

export function ConversationWorkspace(props: Props) {
    const narrow = useNarrowLayout();
    const workspaceRef = useRef<HTMLElement>(null);
    const headerRef = useRef<HTMLElement>(null);
    useLayoutEffect(() => {
        const header = headerRef.current;
        if (!header) return;
        const update = () => workspaceRef.current?.style.setProperty("--cw-context-height", `${header.getBoundingClientRect().height}px`);
        const observer = new ResizeObserver(update);
        observer.observe(header);
        update();
        return () => observer.disconnect();
    }, []);
    const toggleRef = useRef<HTMLButtonElement>(null);
    const { request: dictionaryRequest, consumeRequest } = useDictionary();
    const [activeTool, setActiveTool] = useState<LearningTool>("feedback");
    const [toolFocusRequest, setToolFocusRequest] = useState(0);
    const handledDictionaryRequest = useRef<number | null>(null);
    const toolsVisible = narrow ? props.mobileView === "feedback" : props.toolsOpen;

    const closeTools = useCallback(() => {
        props.onToolsOpenChange(false);
        requestAnimationFrame(() => toggleRef.current?.focus({ preventScroll: true }));
    }, [props.onToolsOpenChange]);
    const openTool = useCallback((tool: LearningTool) => {
        setActiveTool(tool);
        setToolFocusRequest(value => value + 1);
        if (narrow) props.onMobileViewChange("feedback");
        else props.onToolsOpenChange(true);
    }, [narrow, props.onMobileViewChange, props.onToolsOpenChange]);

    useEffect(() => {
        if (!toolsVisible && !narrow && workspaceRef.current?.querySelector(".cw-tools")?.contains(document.activeElement)) {
            toggleRef.current?.focus({ preventScroll: true });
        }
    }, [toolsVisible, narrow]);
    useEffect(() => {
        if (!dictionaryRequest || handledDictionaryRequest.current === dictionaryRequest.id) return;
        handledDictionaryRequest.current = dictionaryRequest.id;
        openTool("dictionary");
        consumeRequest(dictionaryRequest.id);
    }, [dictionaryRequest, openTool, consumeRequest]);

    const feedback = useFeedbackBadges(props.activeThread.id);
    const available = !props.historyLoading && !props.historyError;
    const selectedMessage = available ? props.messages.find(message =>
        message.id === props.selectedMessageId && message.id !== props.pendingUserMessageId && message.role === "user",
    ) ?? null : null;
    const latestUserMessage = available ? [...props.messages].reverse().find(message =>
        message.role === "user" && message.id !== props.pendingUserMessageId,
    ) ?? null : null;
    const latestAssistantMessage = available ? [...props.messages].reverse().find(message => message.role === "assistant") ?? null : null;
    const feedbackMessage = narrow ? selectedMessage ?? latestUserMessage : selectedMessage;
    const feedbackBadge = feedbackMessage ? feedback.badges[feedbackMessage.id] : undefined;
    const mobileTitle = {
        threads: "Causerie", mascot: props.activeThread.title, history: "Conversation history",
        feedback: activeTool === "feedback" ? "Feedback" : "Learning Tools",
    }[props.mobileView];
    const threadLanguage = props.activeThread.language ?? props.context.language;
    const threadLanguageOption = LANGUAGE_OPTIONS.find(option => option.value === threadLanguage || option.locale === threadLanguage);
    const language = LANGUAGE_OPTIONS.find(option => option.value === props.context.language);
    useEffect(() => {
        if (!narrow) return;
        workspaceRef.current?.querySelector<HTMLElement>(props.mobileView === "threads" ? ".cw-brand" : ".cw-mobile-title")?.focus({ preventScroll: true });
    }, [narrow, props.mobileView, props.activeThread.id]);

    function selectMessage(id: string) {
        props.onSelectMessage(id);
        openTool("feedback");
    }
    function toolsKeyDown(event: KeyboardEvent<HTMLElement>) {
        if (event.defaultPrevented || narrow) return;
        if (event.key === "Escape") {
            event.preventDefault();
            closeTools();
        }

    }

    return <main ref={workspaceRef} className="cw cw-redux" data-mobile-view={props.mobileView}
        data-tools-docked={!narrow && props.toolsOpen || undefined}>
            <header className="cw-mobile-toolbar">
                <button
                    type="button"
                    aria-label={
                        props.mobileView === "mascot"
                            ? "Back to threads"
                            : "Back to mascot"
                    }
                    disabled={
                        props.mobileView === "mascot" &&
                        props.navigationDisabled
                    }
                    onClick={() => props.onMobileViewChange(
                        props.mobileView === "mascot"
                            ? "threads"
                            : "mascot",
                    )}
                >
                    ←
                </button>

                <h2 className="cw-mobile-title" tabIndex={-1}>
                    {mobileTitle}
                </h2>

                <nav aria-label="Conversation views">
                    <button
                        type="button"
                        aria-label="Open conversation history"
                        aria-pressed={props.mobileView === "history"}
                        onClick={() => props.onMobileViewChange("history")}
                    >
                        History
                    </button>

                    <button type="button" aria-label="Open learning tools"
                        aria-pressed={props.mobileView === "feedback"}
                        onClick={() => openTool(activeTool)}>
                        Learning tools
                    </button>

                    {feedbackBadge?.available && (
                        <FeedbackTutorialCue
                            messageId={feedbackMessage?.id ?? ""}
                            available={feedbackBadge.available}
                            unread={feedbackBadge.unread}>
                            <button
                                type="button"
                                className="cw-feedback-shortcut"
                                data-unread={feedbackBadge.unread || undefined}
                                aria-label={
                                    feedbackBadge.unread
                                        ? "Open unread feedback"
                                        : "Open feedback"
                                }
                                aria-pressed={props.mobileView === "feedback" && activeTool === "feedback"}
                                onClick={() =>
                                    openTool("feedback")
                                }
                            >
                                <span aria-hidden="true">!</span>

                                {feedbackBadge.unread && (
                                    <span
                                        className="cw-unread-dot"
                                        aria-hidden="true"
                                    />
                                )}
                            </button>
                        </FeedbackTutorialCue>

                    )}
                </nav>
            </header>


        <ThreadSidebar threads={props.threads} activeThreadId={props.activeThread.id}
            disabled={props.navigationDisabled} onSelect={props.onSelectThread}
            onCreate={props.onCreateThread} onRename={props.onRenameThread} onDelete={props.onDeleteThread} />

        <section className="cw-workspace-main" aria-label={props.activeThread.title}>
            <header ref={headerRef} className="cw-workspace-header">
                <div className="cw-language-context">
                    <h2>{language?.label ?? props.context.language}</h2>
                    {props.context.proficiency && <span className="cw-muted">{props.context.proficiency}</span>}
                    <p className="cw-thread-language">Thread language: {threadLanguageOption?.label ?? threadLanguage}</p>
                </div>
                <div className="cw-context-goals">
                    <p>Learning goals</p>
                    <ul className="cw-goals">{props.context.goals.map(goal => <li key={goal}>{goal}</li>)}</ul>
                    {props.context.goals.length === 0 && <p className="cw-muted">No goals selected</p>}
                </div>
                <div className="cw-workspace-actions">
                    <time dateTime={props.activeThread.createdAt} aria-label="Conversation date">
                        {new Date(props.activeThread.createdAt).toLocaleDateString()}
                    </time>

                </div>
                {feedback.error && <div className="cw-feedback-error" role="alert">
                    Could not update feedback indicators: {feedback.error}
                    <button type="button" onClick={() => void feedback.refresh()}>Retry</button>
                </div>}
            </header>
                <button ref={toggleRef} type="button" className="cw-tools-toggle"
                    aria-label={props.toolsOpen ? "Close learning tools" : "Open learning tools"}
                    title={props.toolsOpen ? "Close learning tools" : "Open learning tools"}
                    aria-controls="workspace-learning-tools" aria-expanded={props.toolsOpen}
                    onClick={() => props.toolsOpen ? closeTools() : openTool(activeTool)}>
                    <span aria-hidden="true">{props.toolsOpen ? "›" : "‹"}</span>
                </button>
            <div className="cw-conversation-body">

                <div className="cw-partner">
                    {!narrow && <div id="tutorial-discovery-host" className="cw-tutorial-rail" />}
                    <MascotStage threadId={props.activeThread.id} status={props.status}
                        message={latestAssistantMessage} historyUnavailable={!available}
                        languageCode={threadLanguageOption?.code} compact={!narrow}>
                        {props.mascot}
                    </MascotStage>
                </div>
                <div className="cw-timeline">
                    {props.historyLoading ? <div className="cw-history" role="status">Loading conversation…</div>
                        : props.historyError ? <div className="cw-history">
                            <p role="alert">{props.historyError}</p>
                            <button type="button" onClick={props.onRetryHistory}>Retry loading</button>
                        </div> : <MessageHistory threadId={props.activeThread.id} prompt={props.activeThread.prompt}
                            messages={props.messages} selectedMessageId={props.selectedMessageId}
                            onSelectMessage={selectMessage} feedbackBadges={feedback.badges}
                            visible={!narrow || props.mobileView === "history"}
                            latestAssistantId={latestAssistantMessage?.id} status={props.status}
                            languageCode={threadLanguageOption?.code} showTail={!narrow} pendingUserMessageId={props.pendingUserMessageId} />}
                </div>
            </div>
            <div className="cw-compose-area">
                <div className="tutorial-slot">
                    <TutorialPanel onShowHistory={() => { if (narrow) props.onMobileViewChange("history"); }} onAskDot={() => openTool("ask")} messages={props.messages} threadId={props.activeThread.id}
                        voice={props.activeThread.conversationMode === "voice"}
                        busy={props.sendDisabled || props.historyLoading || !!props.historyError} onCreateThread={props.onCreateThread} />
                </div>
                {props.activeThread.conversationMode === "voice" ? (
                    <VoiceComposer
                        key={`${props.userId}:${props.activeThread.id}:${threadLanguage}`}
                        threadId={props.activeThread.id}
                        language={threadLanguage}
                        live={props.activeThread.liveConversation ?? false}
                        disabled={props.sendDisabled}
                        canCancel={props.canCancel}
                        cancelling={props.cancelling}
                        messages={props.messages}
                        onSend={props.onVoiceSend}
                        onCancel={props.onCancel}
                    />
                ) : (
                    <MessageComposer
                        userId={props.userId}
                        threadId={props.activeThread.id}
                        key={`${props.userId}:${props.activeThread.id}:${threadLanguage}`}
                        language={threadLanguage}
                        disabled={props.sendDisabled}
                        canCancel={props.canCancel}
                        cancelling={props.cancelling}
                        onSend={props.onSend}
                        onCancel={props.onCancel}
                        draftKey={`causerie:draft:v1:${props.activeThread.id}`}
                    />
                )}

            </div>
        </section>
        <aside id="workspace-learning-tools" className="cw-tools" hidden={!toolsVisible}
            aria-label="Learning Tools" onKeyDown={toolsKeyDown}>
            <LearningTools onTeacherResponse={props.onTeacherResponse} threadId={props.activeThread.id} language={threadLanguage}
                disabled={props.navigationDisabled} visible={toolsVisible} activeTool={activeTool}
                onToolChange={setActiveTool} focusRequest={toolFocusRequest} feedbackMessage={feedbackMessage}
                unreadFeedback={Object.values(feedback.badges).some(badge => badge.unread)} onRead={feedback.markRead}
                />
        </aside>
        {narrow && <div id="tutorial-discovery-host" className="cw-tutorial-rail" />}
    </main>;
}
