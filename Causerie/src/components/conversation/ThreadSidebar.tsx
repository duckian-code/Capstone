import type { ConversationSummary } from "../../data/models/conversation-types.ts";
import { AccountPanel } from "../settings/SettingsMenus.tsx";
import { ThreadActions } from "./ThreadActions";

interface Props {
    threads: ConversationSummary[];
    activeThreadId: string;
    disabled?: boolean;
    inert?: boolean;
    onSelect: ( id: string ) => void;
    onCreate: () => void;
    onRename: (id: string, title: string) => Promise<void>;
    onDelete: (id: string) => Promise<void>;
}

export function ThreadSidebar({
                                  threads,
                                  activeThreadId,
                                  disabled = false,
                                  inert = false,
                                  onSelect,
                                  onCreate,
                                  onRename,
                                  onDelete,
                              }: Props) {
    return (
        <aside className="cw-sidebar" inert={inert}>
            <header className="cw-brand-header">
                <h1 className="cw-brand" tabIndex={-1}>Causerie</h1>
            </header>

            <div className="cw-sidebar-body">
                <button
                    type="button"
                    className="cw-new-thread"
                    data-thread-action-focus
                    disabled={disabled}
                    onClick={onCreate}>
                    + New thread
                </button>

                <nav className="cw-thread-nav" aria-label="Conversations">
                    {threads.length === 0 && (
                        <p className="cw-muted">No conversations yet.</p>
                    )}

                    <ul className="cw-thread-list">
                        {threads.map((thread) => (
                            <li key={thread.id}>
                                <ThreadActions
                                    thread={thread}
                                    active={thread.id === activeThreadId}
                                    disabled={disabled}
                                    onSelect={onSelect}
                                    onRename={onRename}
                                    onDelete={onDelete}
                                />
                            </li>
                        ))}
                    </ul>
                </nav>
            </div>

            <footer className="cw-account-footer">
                <AccountPanel disabled={disabled} />
            </footer>
        </aside>
    )
}