import {
    useEffect,
    useId,
    useLayoutEffect,
    useRef,
    useState,
} from "react";
import { createPortal } from "react-dom";
import type { ConversationSummary } from "../../data/models/conversation-types";
import { parseCommandError } from "../../services/command-error";

interface Props {
    thread: ConversationSummary;
    active: boolean;
    disabled: boolean;
    onSelect: (id: string) => void;
    onRename: (id: string, title: string) => Promise<void>;
    onDelete: (id: string) => Promise<void>;
}

type Action = "rename" | "delete";
type MenuPosition = { x: number; y: number };

export function ThreadActions({
                                  thread,
                                  active,
                                  disabled,
                                  onSelect,
                                  onRename,
                                  onDelete,
                              }: Props) {
    const [action, setAction] = useState<Action | null>(null);
    const [menu, setMenu] = useState<MenuPosition | null>(null);

    const menuId = useId();
    const rowRef = useRef<HTMLDivElement>(null);
    const threadRef = useRef<HTMLButtonElement>(null);
    const overflowRef = useRef<HTMLButtonElement>(null);
    const menuRef = useRef<HTMLDivElement>(null);
    const returnFocus = useRef<HTMLButtonElement | null>(null);

    function closeMenu(restoreFocus = true) {
        setMenu(null);

        if (restoreFocus && returnFocus.current?.isConnected) {
            returnFocus.current.focus({ preventScroll: true });
        }
    }

    function openMenu(
        trigger: HTMLButtonElement,
        position?: MenuPosition,
    ) {
        if (disabled) return;

        returnFocus.current = trigger;
        const bounds = trigger.getBoundingClientRect();

        setMenu(position ?? {
            x: bounds.left,
            y: bounds.bottom + 4,
        });
    }

    function chooseAction(next: Action) {
        // Restore focus before opening the dialog so its existing
        // focus-restoration logic remembers a persistent row control.
        closeMenu();
        setAction(next);
    }

    useEffect(() => {
        if (disabled) setMenu(null);
    }, [disabled]);

    useLayoutEffect(() => {
        if (!menu || disabled) return;

        const element = menuRef.current;
        if (!element) return;

        const bounds = element.getBoundingClientRect();

        element.style.left = `${Math.max(
            8,
            Math.min(menu.x, window.innerWidth - bounds.width - 8),
        )}px`;

        element.style.top = `${Math.max(
            8,
            Math.min(menu.y, window.innerHeight - bounds.height - 8),
        )}px`;

        element.querySelector<HTMLButtonElement>(
            '[role="menuitem"]',
        )?.focus({ preventScroll: true });
    }, [menu, disabled]);

    useEffect(() => {
        if (!menu || disabled) return;

        function outsidePointer(event: PointerEvent) {
            const target = event.target;
            if (!(target instanceof Node)) return;

            if (
                !menuRef.current?.contains(target) &&
                !rowRef.current?.contains(target)
            ) {
                // Let the clicked control receive focus normally.
                setMenu(null);
            }
        }

        function layoutChanged(event: Event) {
            // Scrolling inside the menu itself must remain possible.
            if (
                event.type === "scroll" &&
                event.target instanceof Node &&
                menuRef.current?.contains(event.target)
            ) {
                return;
            }

            if (menuRef.current?.contains(document.activeElement)) {
                returnFocus.current?.focus({ preventScroll: true });
            }

            setMenu(null);
        }

        document.addEventListener("pointerdown", outsidePointer, true);
        document.addEventListener("scroll", layoutChanged, true);
        window.addEventListener("resize", layoutChanged);

        return () => {
            document.removeEventListener("pointerdown", outsidePointer, true);
            document.removeEventListener("scroll", layoutChanged, true);
            window.removeEventListener("resize", layoutChanged);
        };
    }, [menu, disabled]);

    const menuOpen = menu !== null && !disabled;

    return (
        <>
            <div
                ref={rowRef}
                className="cw-thread-row"
                onContextMenu={(event) => {
                    event.preventDefault();
                    event.stopPropagation();

                    const trigger = threadRef.current;
                    if (!trigger || disabled) return;

                    const keyboardInvocation =
                        event.clientX === 0 && event.clientY === 0;

                    openMenu(
                        trigger,
                        keyboardInvocation
                            ? undefined
                            : { x: event.clientX, y: event.clientY },
                    );
                }}
                onKeyDown={(event) => {
                    if (
                        event.key === "ContextMenu" ||
                        (event.shiftKey && event.key === "F10")
                    ) {
                        event.preventDefault();
                        event.stopPropagation();

                        const trigger =
                            event.target === overflowRef.current
                                ? overflowRef.current
                                : threadRef.current;

                        if (trigger) openMenu(trigger);
                    }
                }}>
                <button
                    ref={threadRef}
                    type="button"
                    className="cw-thread"
                    data-thread-action-focus
                    aria-current={active ? "page" : undefined}
                    disabled={disabled}
                    onClick={() => {
                        closeMenu(false);
                        onSelect(thread.id);
                    }}>
                    {thread.title}
                </button>

                <button
                    ref={overflowRef}
                    type="button"
                    className="cw-thread-menu-trigger"
                    aria-label={`Actions for thread: ${thread.title}`}
                    aria-haspopup="menu"
                    aria-expanded={menuOpen}
                    aria-controls={menuOpen ? menuId : undefined}
                    disabled={disabled}
                    onClick={(event) => {
                        if (menuOpen) {
                            closeMenu();
                        } else {
                            openMenu(event.currentTarget);
                        }
                    }}>
                    <span aria-hidden="true">⋯</span>
                </button>
            </div>

            {menuOpen && createPortal(
                <div
                    ref={menuRef}
                    id={menuId}
                    className="cw-thread-context-menu"
                    role="menu"
                    aria-label={`Actions for ${thread.title}`}
                    style={{ left: menu.x, top: menu.y }}
                    onContextMenu={(event) => event.preventDefault()}
                    onBlur={(event) => {
                        if (
                            !event.currentTarget.contains(event.relatedTarget) &&
                            !rowRef.current?.contains(event.relatedTarget)
                        ) {
                            setMenu(null);
                        }
                    }}
                    onKeyDown={(event) => {
                        const items = Array.from(
                            event.currentTarget.querySelectorAll<HTMLButtonElement>(
                                '[role="menuitem"]',
                            ),
                        );

                        const current = items.findIndex(
                            (item) => item === document.activeElement,
                        );

                        let next: number | null = null;

                        switch (event.key) {
                            case "ArrowDown":
                                next = (current + 1) % items.length;
                                break;
                            case "ArrowUp":
                                next = (current - 1 + items.length) % items.length;
                                break;
                            case "Home":
                                next = 0;
                                break;
                            case "End":
                                next = items.length - 1;
                                break;
                            case "Escape":
                                event.preventDefault();
                                event.stopPropagation();
                                closeMenu();
                                return;
                            case "Tab":
                                // Resume normal tab navigation from the trigger.
                                closeMenu();
                                return;
                        }

                        if (next !== null) {
                            event.preventDefault();
                            items[next]?.focus();
                        }
                    }}>
                    <button
                        type="button"
                        role="menuitem"
                        tabIndex={-1}
                        onClick={() => chooseAction("rename")}>
                        Rename
                    </button>

                    <button
                        type="button"
                        role="menuitem"
                        tabIndex={-1}
                        onClick={() => chooseAction("delete")}>
                        Delete
                    </button>
                </div>,
                document.body,
            )}

            {action && (
                <ThreadActionDialog
                    action={action}
                    thread={thread}
                    onRename={onRename}
                    onDelete={onDelete}
                    onClose={() => setAction(null)}
                />
            )}
        </>
    );
}

function ThreadActionDialog({action, thread, onRename, onDelete, onClose}: {
    action: Action; thread: ConversationSummary; onRename: Props["onRename"]; onDelete: Props["onDelete"]; onClose: () => void;
}) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const pending = useRef(false);
    const alive = useRef(false);

    const [title, setTitle] = useState(thread.title);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const deleting = action === "delete";

    useEffect(() => {
        const dialog = dialogRef.current;
        const previousFocus = document.activeElement;

        alive.current = true;
        dialog?.showModal();

        return () => {
            alive.current = false;
            dialog?.close();

            // Deleting the final thread removes the original trigger.
            window.requestAnimationFrame(() => {
                if (
                    previousFocus instanceof HTMLElement &&
                    previousFocus.isConnected &&
                    !previousFocus.matches(":disabled")
                ) {
                    previousFocus.focus({ preventScroll: true });
                } else {
                    document.querySelector<HTMLElement>(
                        "[data-thread-action-focus]",
                    )?.focus({ preventScroll: true });
                }
            });
        };
    }, []);

    function close() {
        if (!pending.current) onClose();
    }

    async function submit() {
        if (pending.current) return;

        const name = title.trim();

        if (!deleting && (!name || name.length > 100)) {
            setError("Enter a thread name between 1 and 100 characters.");
            return;
        }

        pending.current = true;
        setBusy(true);
        setError(null);

        try {
            if (deleting) {
                await onDelete(thread.id);
            } else {
                await onRename(thread.id, name);
            }

            if (alive.current) onClose();
        } catch (reason: unknown) {
            if (alive.current) {
                setError(parseCommandError(reason).message);
            }
        } finally {
            pending.current = false;

            if (alive.current) {
                setBusy(false);
            }
        }
    }

    return (
        <dialog
            ref={dialogRef}
            className="cw-thread-dialog"
            aria-labelledby="thread-action-title"
            aria-describedby={deleting ? "thread-delete-description" : undefined}
            onCancel={(event) => {
                event.preventDefault();
                close();
            }}
        >
            <form
                aria-busy={busy}
                onSubmit={(event) => {
                    event.preventDefault();
                    void submit();
                }}
            >
                <h2 id="thread-action-title">
                    {deleting ? "Delete this thread?" : "Rename thread"}
                </h2>

                {deleting ? (
                    <p id="thread-delete-description">
                        Permanently delete <strong>“{thread.title}”</strong> and
                        its messages, feedback, and saved hints?
                        This cannot be undone. Your stickies will be kept.
                    </p>
                ) : (
                    <>
                        <label htmlFor="thread-new-name">Thread name</label>
                        <input
                            id="thread-new-name"
                            autoFocus
                            required
                            maxLength={100}
                            disabled={busy}
                            value={title}
                            onFocus={(event) => event.currentTarget.select()}
                            onChange={(event) => {
                                setTitle(event.currentTarget.value);
                                setError(null);
                            }}
                        />
                    </>
                )}

                {error && (
                    <p className="cw-thread-error" role="alert">
                        {error}
                    </p>
                )}

                <div className="cw-thread-dialog-actions">
                    <button
                        type="button"
                        autoFocus={deleting}
                        disabled={busy}
                        onClick={close}
                    >
                        Cancel
                    </button>

                    <button
                        type="submit"
                        className={deleting ? "thread-action-delete" : undefined}
                        disabled={
                            busy ||
                            (!deleting && (
                                !title.trim() ||
                                title.trim() === thread.title
                            ))
                        }
                    >
                        {busy
                            ? deleting ? "Deleting…" : "Saving…"
                            : deleting ? "Delete thread" : "Save name"}
                    </button>
                </div>
            </form>
        </dialog>
    );
}