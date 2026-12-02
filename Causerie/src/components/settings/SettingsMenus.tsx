import { tutorialAction } from "../../services/tutorial";
import { ProfileAssessmentHistory } from "../assessment/AssessmentTrends";
import { AssessmentHistory } from "../assessment/AssessmentResults";
import { AssessmentDialog } from "../assessment/AssessmentDialog";
import { createContext, useContext, useEffect, useRef, useState} from "react";
import type {FormEvent, ReactNode} from "react";
import { createPortal } from "react-dom";

import type {User, UserChanges} from "../../data/models/dao-types";
import {LANGUAGE_OPTIONS, PRONOUN_OPTIONS} from "../../data/models/onboarding-types";
import { dal } from "../../data/dal";
import { credentials } from "../../services/credentials";
import { parseCommandError } from "../../services/command-error";

import {SETTINGS_SECTIONS, type SettingsDraft} from "./settings-sections";

import type { GoalSettings } from "../../data/models/goal-types.ts";

import {
    reminders,
    remindersEqual,
    type ReminderSettings,
} from "../../services/reminders";

import "./settings.css";
import { PersonalDictionarySettings } from "./PersonalDictionarySettings";
import {
    proficiency,
    type ProficiencyLevel,
} from "../../services/proficiency";
import { ResetApplicationButton } from "../ResetApplicationButton";
import { TutorialMenu } from "../onboarding/TutorialProvider";

const DEFAULT_AVATAR_URL = "/images/default-avatar.png";

interface SettingsContextValue {
    user: User;
    openProfile: () => void;
    openSettings: () => void;
    openSection: (section: "goals" | "reminders") => void;
    openAssessment: () => void;
    openAssessmentHistory: () => void;
    openAssessmentFromSettings: () => void;
    assessmentRevision: number;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

interface ProviderProps {
    user: User;
    onUserChange: (userId: string, changes: UserChanges) => void;
    children: ReactNode;
    goalSettings: GoalSettings;
    onGoalsChange: (userId: string, settings: GoalSettings) => void;
}

export function SettingsProvider({user, onUserChange, goalSettings, onGoalsChange, children}: ProviderProps) {
    const [menu, setMenu] = useState<"profile" | "settings" | null>(
        null,
    );

    const [sectionRequest, setSectionRequest] = useState<{ id: string; nonce: number } | null>(null);
    useEffect(() => { if (menu) tutorialAction(menu === "profile" ? "profile" : "settings")(); }, [menu]);
    const [assessmentOpen, setAssessmentOpen] = useState(false);
    const [assessmentRevision, setAssessmentRevision] = useState(0);
    const [historyRequest, setHistoryRequest] = useState(0);

    function visitAssessmentHistory(startTest: boolean) {
        setHistoryRequest(n => n + 1);
        setMenu("profile");
        if (startTest) setAssessmentOpen(true);
    }

    useEffect(() => {
        function openApiSettings() {
            setMenu("settings");
        }

        window.addEventListener(
            "causerie:open-api-settings",
            openApiSettings,
        );

        return () => {
            window.removeEventListener(
                "causerie:open-api-settings",
                openApiSettings,
            );
        };
    }, []);

    function applyChanges(changes: UserChanges) {
        onUserChange(user.id, changes);
    }

    return (
        <SettingsContext.Provider
            value={{
                user,
                openProfile: () => { setHistoryRequest(0); setMenu("profile"); },
                openSettings: () => { setSectionRequest(null); setMenu("settings"); },
                openSection: id => { setSectionRequest({ id, nonce: Date.now() }); setMenu("settings"); },
                openAssessment: () => setAssessmentOpen(true),
                openAssessmentHistory: () => visitAssessmentHistory(false),
                openAssessmentFromSettings: () => visitAssessmentHistory(true),
                assessmentRevision,
            }}
        >
            {children}

            {menu === "profile" && (
                <ProfileMenu
                    historyRequest={historyRequest}
                    assessmentOpen={assessmentOpen}
                    user={user}
                    onSaved={applyChanges}
                    onClose={() => setMenu(null)}
                />
            )}

            {menu === "settings" && (
                <FullSettingsMenu
                    sectionRequest={sectionRequest}
                    user={user}
                    onSaved={applyChanges}
                    onClose={() => setMenu(null)}
                    goalSettings={goalSettings}
                    onGoalsSaved={(settings) => onGoalsChange(user.id, settings)}
                />
            )}
            {assessmentOpen && <AssessmentDialog
                key={user.id} userId={user.id}
                onClose={() => setAssessmentOpen(false)}
                onCompleted={() => setAssessmentRevision(n => n + 1)}
            />}
        </SettingsContext.Provider>
    );
}

export function useSettings() {
    const context = useContext(SettingsContext);

    if (!context) {
        throw new Error(
            "Settings controls must be inside SettingsProvider.",
        );
    }

    return context;
}

function Avatar({source, name}: { source?: string | null; name: string; }) {
    const src = source || DEFAULT_AVATAR_URL;
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        setFailed(false);
    }, [src]);

    if (failed) {
        return (
            <span className="settings-avatar-fallback" aria-hidden="true">
                {name.trim().charAt(0).toUpperCase() || "?"}
            </span>
        );
    }

    return (
        <img
            className="settings-avatar"
            src={src}
            alt=""
            onError={() => setFailed(true)}
        />
    );
}

export function AccountPanel({disabled = false}: { disabled?: boolean; }) {
    const { user, openProfile, openSettings } = useSettings();
    const name = user.display_name || "Your profile";

    return (
        <div className="account-panel">
            <button
                type="button"
                className="account-profile"
                disabled={disabled}
                onClick={openProfile}
                aria-label={`Open profile settings for ${name}`}
            >
                <Avatar source={user.avatar_data_url} name={name} />

                <span className="account-summary">
                    <strong>{name}</strong>
                    <small>{user.pronouns || "Your profile"}</small>
                </span>
            </button>

            <button
                type="button"
                className="account-gear"
                disabled={disabled}
                onClick={openSettings}
                aria-label="Open application settings"
                title="Settings"
            >
                <svg
                    viewBox="0 0 24 24"
                    width="22"
                    height="22"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    aria-hidden="true"
                >
                    <path
                        d="m9 3-.6 2.3-2 .9L4.2 5.6 2.7 8.2
                           4.3 10v2l-1.6 1.8 1.5 2.6 2.2-.6
                           2 .9L9 19h3l.6-2.3 2-.9 2.2.6
                           1.5-2.6L16.7 12v-2l1.6-1.8
                           -1.5-2.6-2.2.6-2-.9L12 3Z"
                        transform="translate(1.5 1)"
                    />
                    <circle cx="12" cy="12" r="3" />
                </svg>
            </button>
        </div>
    );
}

interface ModalProps {
    title: string;
    className?: string;
    wide?: boolean;
    nonModal?: boolean;
    dirty: boolean;
    busy: boolean;
    onClose: () => void;
    children: ReactNode;
}

function SettingsModal({title, className = "", wide = false, nonModal = false, dirty, busy, onClose, children,}: ModalProps) {
    const dialogRef = useRef<HTMLDialogElement>(null);
    const [confirmClose, setConfirmClose] = useState(false);

    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;

        const previousFocus = document.activeElement;
        if (nonModal) dialog.show();
        else dialog.showModal();

        return () => {
            const restoreFocus = !nonModal || dialog.contains(document.activeElement);
            dialog.close();

            if (
                restoreFocus && previousFocus instanceof HTMLElement &&
                previousFocus.isConnected
            ) {
                previousFocus.focus();
            }
        };
    }, [nonModal]);

    useEffect(() => {
        if (!dirty) {
            setConfirmClose(false);
        }
    }, [dirty]);

    useEffect(() => {
        if (!nonModal) return;
        const dismissOutside = (event: PointerEvent) => {
            const dialog = dialogRef.current;
            if (!dialog || !(event.target instanceof Node) || dialog.contains(event.target)) return;
            // Assessment dialogs opened from the profile own their interactions.
            if (document.querySelector('dialog:modal')) return;
            if (busy) return;
            if (dirty) setConfirmClose(true);
            else onClose();
        };
        document.addEventListener('pointerdown', dismissOutside);
        return () => document.removeEventListener('pointerdown', dismissOutside);
    }, [nonModal, busy, dirty, onClose]);

    function requestClose() {
        if (busy) return;

        if (dirty) {
            setConfirmClose(true);
        } else {
            onClose();
        }
    }

    return createPortal(
        <dialog
            ref={dialogRef}
            className={
                `settings-modal ${wide ? "settings-modal-wide" : ""} ${className}`
            }
            aria-labelledby="settings-modal-title"
            aria-busy={busy}
            aria-modal={!nonModal}
            onKeyDown={event => {
                if (nonModal && event.key === "Escape") {
                    event.preventDefault();
                    event.stopPropagation();
                    requestClose();
                }
            }}
            onCancel={(event) => {
                event.preventDefault();
                requestClose();
            }}
            onClick={(event) => {
                if (event.target !== event.currentTarget) return;

                const bounds =
                    event.currentTarget.getBoundingClientRect();

                if (
                    event.clientX < bounds.left ||
                    event.clientX > bounds.right ||
                    event.clientY < bounds.top ||
                    event.clientY > bounds.bottom
                ) {
                    requestClose();
                }
            }}
        >
            <header className="settings-modal-header">
                <h2 id="settings-modal-title">{title}</h2>

                <button
                    type="button"
                    className="settings-close"
                    disabled={busy}
                    aria-label={`Close ${title}`}
                    onClick={requestClose}
                >
                    ×
                </button>
            </header>

            {confirmClose && (
                <div className="settings-close-confirmation">
                    <p role="alert">You have unsaved changes.</p>

                    <div className="settings-actions">
                        <button
                            type="button"
                            disabled={busy}
                            onClick={() => setConfirmClose(false)}
                        >
                            Keep editing
                        </button>

                        <button
                            type="button"
                            disabled={busy}
                            onClick={onClose}
                        >
                            Discard and close
                        </button>
                    </div>
                </div>
            )}

            {children}
        </dialog>,
        document.body,
    );
}

interface EditorProps {
    user: User;
    onSaved: (changes: UserChanges) => void;
    onClose: () => void;
}

export async function readAvatar(file: File): Promise<string> {
    const allowedTypes = ["image/png", "image/jpeg", "image/webp"];

    if (!allowedTypes.includes(file.type)) {
        throw new Error("Choose a PNG, JPEG, or WebP image.");
    }

    if (file.size > 2 * 1024 * 1024) {
        throw new Error("Choose an image smaller than 2 MB.");
    }

    const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();

        reader.onload = () => {
            if (typeof reader.result === "string") {
                resolve(reader.result);
            } else {
                reject(new Error("The image could not be read."));
            }
        };

        reader.onerror = () => {
            reject(new Error("The image could not be read."));
        };

        reader.onabort = () => {
            reject(new Error("Image loading was cancelled."));
        };

        reader.readAsDataURL(file);
    });

    // Verify selected file can actually be decoded image
    await new Promise<void>((resolve, reject) => {
        const image = new Image();

        image.onload = () => resolve();
        image.onerror = () => {
            reject(new Error("The selected image could not be opened."));
        };

        image.src = dataUrl;
    });

    return dataUrl;
}

function ProfileMenu({ user, onSaved, onClose, historyRequest, assessmentOpen }: EditorProps & { historyRequest: number; assessmentOpen: boolean }) {
    const { openAssessment, assessmentRevision } = useSettings();
    const historyHeading = useRef<HTMLHeadingElement>(null);
    useEffect(() => {
        if (!historyRequest || assessmentOpen) return;
        const timer = window.setTimeout(() => {
            historyHeading.current?.scrollIntoView({ block: "start" });
            historyHeading.current?.focus({ preventScroll: true });
        }, 0);
        return () => window.clearTimeout(timer);
    }, [historyRequest, assessmentOpen]);
    const fileRef = useRef<HTMLInputElement>(null);
    const busyRef = useRef(false);

    const [name, setName] = useState(user.display_name ?? "");
    const [pronouns, setPronouns] = useState(user.pronouns ?? "");
    const [avatar, setAvatar] = useState<string | null>(user.avatar_data_url ?? null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [saved, setSaved] = useState(false);

    const dirty =
        name !== (user.display_name ?? "") ||
        pronouns !== (user.pronouns ?? "") ||
        avatar !== (user.avatar_data_url ?? null);

    async function chooseAvatar(file: File) {
        if (busyRef.current) return;

        busyRef.current = true;
        setBusy(true);
        setError(null);
        setSaved(false);

        try {
            setAvatar(await readAvatar(file));
        } catch (reason) {
            setError(parseCommandError(reason).message);
        } finally {
            busyRef.current = false;
            setBusy(false);
        }
    }

    async function save(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (busyRef.current || !dirty) return;

        const displayName = name.trim();

        if (!displayName || displayName.length > 80) {
            setError("Enter a name between 1 and 80 characters.");
            return;
        }

        if (!PRONOUN_OPTIONS.some(
            (option) => option.value === pronouns,
        )) {
            setError("Select your pronouns.");
            return;
        }

        busyRef.current = true;
        setBusy(true);
        setError(null);
        setSaved(false);

        try {
            await dal.users.saveIdentity(
                user.id,
                displayName,
                pronouns,
                avatar,
            );

            onSaved({
                display_name: displayName,
                pronouns,
                avatar_data_url: avatar,
            });

            setName(displayName);
            setSaved(true);
        } catch (reason) {
            setError(parseCommandError(reason).message);
        } finally {
            busyRef.current = false;
            setBusy(false);
        }
    }

    return (
        <SettingsModal title="Your profile" nonModal className="assessment-profile-modal profile-popover" dirty={dirty} busy={busy} onClose={onClose}>
            <form className="settings-form" onSubmit={save}>
                <fieldset disabled={busy}>
                    <legend className="settings-sr-only">
                        Profile fields
                    </legend>

                    <div className="profile-avatar-controls">
                        <button type="button" className="profile-avatar-button" aria-label="Choose a profile picture" onClick={() => fileRef.current?.click()}>
                            <Avatar source={avatar} name={name} />
                        </button>

                        <div className="profile-identity">
                            <h3>{name.trim() || "Your name"}</h3>
                            <p>{pronouns || "Your pronouns"}</p>
                            <span>Click your picture to change it</span>
                        </div>
                    </div>

                    <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" hidden
                           onChange={(event) => {
                               const file = event.currentTarget.files?.[0];
                               event.currentTarget.value = "";

                               if (file) {
                                   void chooseAvatar(file);
                               }
                           }}/>

                    <div className="settings-fields">
                        <label htmlFor="profile-name">Name</label>
                        <input id="profile-name" value={name} maxLength={80} required autoComplete="given-name"
                               onChange={(event) => {
                                   setName(event.currentTarget.value);
                                   setSaved(false);
                               }}
                        />

                        <label htmlFor="profile-pronouns">
                            Pronouns
                        </label>
                        <select id="profile-pronouns" value={pronouns} required
                                onChange={(event) => {
                                    setPronouns(event.currentTarget.value);
                                    setSaved(false);
                                }}
                        >
                            <option value="" disabled>
                                Select pronouns
                            </option>

                            {PRONOUN_OPTIONS.map((option) => (
                                <option key={option.value} value={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </select>
                    </div>

                    {dirty && (
                        <div className="settings-save-bar">
                            <span>You have unsaved changes.</span>
                            <button type="submit">
                                {busy ? "Saving…" : "Save changes"}
                            </button>
                        </div>
                    )}
                </fieldset>

                {error && (
                    <p className="settings-error" role="alert">
                        {error}
                    </p>
                )}

                {saved && !dirty && (
                    <p role="status">Profile saved.</p>
                )}
            </form>
            <section className="settings-section assessment-profile-history" aria-labelledby="profile-assessment-history-title">
                <h3 id="profile-assessment-history-title" ref={historyHeading} tabIndex={-1}>Assessment History</h3>
                <ProfileAssessmentHistory key={user.id} userId={user.id} revision={assessmentRevision} onStart={openAssessment} />
            </section>
        </SettingsModal>
    );
}

interface FullSettingsProps extends EditorProps {
    sectionRequest?: { id: string; nonce: number } | null;
    goalSettings: GoalSettings;
    onGoalsSaved: (settings: GoalSettings) => void;
}

const SETTINGS_NAVIGATION = [
    ...SETTINGS_SECTIONS.map(({ id, label }) => ({ id, label })),
    { id: "assessments", label: "Assessment history" },
    { id: "personal-dictionary", label: "Personal dictionary" },
    { id: "tutorials", label: "Tutorials" },
    { id: "reset", label: "Reset application" },
];

function FullSettingsMenu({ user, goalSettings, onGoalsSaved, onSaved, onClose, sectionRequest }: FullSettingsProps ) {
    const { openAssessmentHistory, openAssessmentFromSettings, assessmentRevision } = useSettings();
    const [pendingHistoryNavigation, setPendingHistoryNavigation] = useState<"history" | "test" | null>(null);
    const [dictionaryOpen, setDictionaryOpen] = useState(false);
    const [dictionaryBusy, setDictionaryBusy] = useState(false);
    const [dictionaryDirty, setDictionaryDirty] = useState(false);
    const dictionaryButton = useRef<HTMLButtonElement>(null);
    const busyRef = useRef(false);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [saved, setSaved] = useState(false);
    const [activeSection, setActiveSection] = useState(SETTINGS_SECTIONS[0]?.id ?? "");
    const settingsContentRef = useRef<HTMLFormElement>(null);
    useEffect(() => {
        if (!sectionRequest) return;
        const frame = requestAnimationFrame(() => scrollToSection(sectionRequest.id));
        return () => cancelAnimationFrame(frame);
    }, [sectionRequest]);

    function scrollToSection(sectionId: string) {
        const container = settingsContentRef.current;
        const section = container?.querySelector<HTMLElement>(
            `#settings-section-${sectionId}`,
        );

        if (!container || !section) return;

        const containerTop =
            container.getBoundingClientRect().top + container.clientTop;

        const top =
            container.scrollTop
            + section.getBoundingClientRect().top
            - containerTop
            - 16;

        container.scrollTo({
            top: Math.max(0, top),
            behavior: window.matchMedia(
                "(prefers-reduced-motion: reduce)",
            ).matches
                ? "auto"
                : "smooth",
        });
    }

    useEffect(() => {
        if (dictionaryOpen) return;

        const container = settingsContentRef.current;
        if (!container) return;

        const sections = SETTINGS_NAVIGATION.flatMap(({ id }) => {
            const element = container.querySelector<HTMLElement>(
                `#settings-section-${id}`,
            );

            return element ? [{ id, element }] : [];
        });

        let frame: number | null = null;

        function updateActiveSection() {
            frame = null;

            if (!container || container.clientHeight === 0) return;

            // Activate a section as its heading reaches the top of the panel
            const activationLine =
                container.getBoundingClientRect().top
                + container.clientTop
                + 32;

            let current = sections[0]?.id;

            for (const section of sections) {
                if (
                    section.element.getBoundingClientRect().top
                    <= activationLine
                ) {
                    current = section.id;
                }
            }

            // Short final sections may never reach the activation line
            const canScroll =
                container.scrollHeight > container.clientHeight + 2;

            const atBottom =
                container.scrollTop + container.clientHeight
                >= container.scrollHeight - 2;

            if (canScroll && atBottom) {
                current = sections[sections.length - 1]?.id;
            }

            if (current) {
                setActiveSection(current);
            }
        }

        function scheduleUpdate() {
            if (frame !== null) return;
            frame = requestAnimationFrame(updateActiveSection);
        }

        container.addEventListener("scroll", scheduleUpdate, {
            passive: true,
        });

        // Account for resizing and settings that finish loading asynchronously
        const observer = new ResizeObserver(scheduleUpdate);
        observer.observe(container);

        for (const section of sections) {
            observer.observe(section.element);
        }

        scheduleUpdate();

        return () => {
            container.removeEventListener("scroll", scheduleUpdate);
            observer.disconnect();

            if (frame !== null) {
                cancelAnimationFrame(frame);
            }
        };
    }, [dictionaryOpen]);

    useEffect(() => {
        function selectApiSettings() {
            setDictionaryOpen(false);

            requestAnimationFrame(() => {
                scrollToSection("onboarding");
            });
        }

        window.addEventListener(
            "causerie:open-api-settings",
            selectApiSettings,
        );

        return () => {
            window.removeEventListener(
                "causerie:open-api-settings",
                selectApiSettings,
            );
        };
    }, []);
    const [draft, setDraft] = useState<SettingsDraft>({
        targetLanguage: user.target_language ?? "French",
        apiKey: "",
        goalSlots: [...goalSettings.slots],
        reminders: null,
        proficiency: null,
    });

    const [savedReminders, setSavedReminders] =
        useState<ReminderSettings | null>(null);

    const [remindersLoading, setRemindersLoading] = useState(true);
    const [remindersLoadError, setRemindersLoadError] =
        useState<string | null>(null);
    const [remindersDeliveryError, setRemindersDeliveryError] =
        useState<string | null>(null);
    const [remindersRevision, setRemindersRevision] = useState(0);

    const [savedProficiency, setSavedProficiency] =
        useState<ProficiencyLevel | null>(null);

    const [proficiencyLoading, setProficiencyLoading] = useState(true);
    const [proficiencyError, setProficiencyError] =
        useState<string | null>(null);
    const [proficiencyRevision, setProficiencyRevision] = useState(0);

    useEffect(() => {
        let cancelled = false;

        setProficiencyLoading(true);
        setProficiencyError(null);

        void proficiency.get(user.id)
            .then((level) => {
                if (cancelled) return;

                setSavedProficiency(level);
                setDraft((previous) => ({
                    ...previous,
                    proficiency: level,
                }));
            })
            .catch((reason: unknown) => {
                if (!cancelled) {
                    setProficiencyError(parseCommandError(reason).message);
                }
            })
            .finally(() => {
                if (!cancelled) {
                    setProficiencyLoading(false);
                }
            });

        return () => {
            cancelled = true;
        };
    }, [user.id, proficiencyRevision]);

    const proficiencyDirty =
        draft.proficiency !== null &&
        savedProficiency !== null &&
        draft.proficiency !== savedProficiency;

    function launchTutorial(action: () => void) {
        if (
            busyRef.current ||
            dictionaryBusy ||
            dirty ||
            dictionaryDirty
        ) {
            return;
        }

        action();
        onClose();

        // Request guidance after Settings closes and replay state updates.
        requestAnimationFrame(() => {
            window.dispatchEvent(
                new Event("causerie:tutorial-request"),
            );
        });
    }

    useEffect(() => {
        let cancelled = false;

        setRemindersLoading(true);
        setRemindersLoadError(null);

        void reminders.get(user.id)
            .then((result) => {
                if (cancelled) return;

                setSavedReminders(result.settings);
                setRemindersDeliveryError(result.last_error);

                setDraft((previous) => ({
                    ...previous,
                    reminders: result.settings,
                }));
            })
            .catch((reason: unknown) => {
                if (!cancelled) {
                    setRemindersLoadError(parseCommandError(reason).message);
                }
            })
            .finally(() => {
                if (!cancelled) setRemindersLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [user.id, remindersRevision]);

    const remindersDirty =
        draft.reminders !== null &&
        savedReminders !== null &&
        !remindersEqual(draft.reminders, savedReminders);

    const goalsDirty = draft.goalSlots.some(
        (id, index) => id !== goalSettings.slots[index]);

    const dirty = draft.targetLanguage !== (user.target_language ?? "French")
        || draft.apiKey.length > 0
        || goalsDirty
        || remindersDirty
        || proficiencyDirty
    ;

    function navigateToHistory(destination: "history" | "test") {
        if (busyRef.current || dictionaryBusy) return;
        if (dirty || dictionaryDirty) { setPendingHistoryNavigation(destination); return; }
        if (destination === "test") openAssessmentFromSettings(); else openAssessmentHistory();
    }

    async function save(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (
            busyRef.current
            || remindersLoading
            || proficiencyLoading
            || !dirty
        ) return;


        if (!LANGUAGE_OPTIONS.some(
            (option) => option.value === draft.targetLanguage,
        )) {
            setError("Select a supported language.");
            return;
        }

        const replacingKey = draft.apiKey.length > 0;
        const apiKey = draft.apiKey.trim();

        if (
            replacingKey &&
            (!apiKey || apiKey.length > 8192 || /\s/.test(apiKey))
        ) {
            setError("Enter an API key without spaces.");
            return;
        }

        busyRef.current = true;
        setBusy(true);
        setError(null);
        setSaved(false);

        let languageSaved = false;
        let keyAttempted = false;
        let goalsSaved = false;
        let remindersSaved = false;
        let proficiencySaved = false;

        try {
            if (
                draft.targetLanguage !== (user.target_language ?? "French")
            ) {
                await dal.users.saveTargetLanguage(user.id, draft.targetLanguage);

                onSaved({ target_language: draft.targetLanguage });

                languageSaved = true;
            }

            if (goalsDirty) {
                const done = tutorialAction("goals");
                const savedGoals = await dal.goals.saveSelection(user.id, draft.goalSlots);
                if (savedGoals.slots.some(Boolean)) done();

                onGoalsSaved(savedGoals);

                setDraft((previous) => ({
                    ...previous,
                    goalSlots: [...savedGoals.slots]
                }));

                goalsSaved = true;
            }

            if (remindersDirty && draft.reminders) {
                const done = tutorialAction("reminders");
                const result = await reminders.save(user.id, draft.reminders);
                if (result.settings.enabled) done();

                setSavedReminders(result.settings);
                setRemindersDeliveryError(result.last_error);

                setDraft((previous) => ({
                    ...previous,
                    reminders: result.settings,
                }));

                remindersSaved = true;
            }

            if (proficiencyDirty && draft.proficiency) {
                const level = await proficiency.save(user.id, draft.proficiency);

                setSavedProficiency(level);
                setDraft((previous) => ({
                    ...previous,
                    proficiency: level,
                }));

                proficiencySaved = true;
            }

            if (replacingKey) {
                keyAttempted = true;
                await credentials.saveApiKey(apiKey);
            }

            setSaved(true);
        } catch (reason) {
            const message = parseCommandError(reason).message;

            setError(
                (languageSaved ? "Your target language was saved. " : "") +
                (goalsSaved ? "Your learning goals were saved. " : "") +
                (remindersSaved ? "Your practice reminders were saved. " : "") +
                (proficiencySaved ? "Your speaking level was saved. " : "") +
                message +
                (keyAttempted ? " Re-enter the replacement API key to retry." : ""),
            );
        } finally {
            // Keep the secret out of form state after attempting its save.
            if (keyAttempted) {
                setDraft((previous) => ({
                    ...previous,
                    apiKey: "",
                }));
            }

            busyRef.current = false;
            setBusy(false);
        }
    }

    return (
        <SettingsModal title={dictionaryOpen ? "Personal dictionary" : "Settings"} wide
                       dirty={dirty || dictionaryDirty} busy={busy || dictionaryBusy} onClose={onClose}>
            <PersonalDictionarySettings
                key={user.id} userId={user.id} active={dictionaryOpen}
                onBusyChange={setDictionaryBusy} onDirtyChange={setDictionaryDirty}
                onBack={() => {
                    setDictionaryOpen(false);
                    requestAnimationFrame(() => dictionaryButton.current?.focus());
                }}
            />
            <div className="settings-layout" style={dictionaryOpen ? { display: "none" } : undefined}>
                <nav
                    className="settings-navigation"
                    aria-label="Settings sections">
                    {SETTINGS_NAVIGATION.map((section) => (
                        <button
                            key={section.id}
                            type="button"
                            aria-controls={`settings-section-${section.id}`}
                            aria-current={
                                activeSection === section.id
                                    ? "location"
                                    : undefined
                            }
                            onClick={() => scrollToSection(section.id)}>
                            {section.label}
                        </button>
                    ))}
                </nav>

                <form
                    id="application-settings-form"
                    ref={settingsContentRef}
                    className="settings-content"
                    onSubmit={save}
                >
                    <fieldset disabled={busy}>
                        <legend className="settings-sr-only">
                            Application settings
                        </legend>

                        {SETTINGS_SECTIONS.map(
                            ({ id, label, Component }) => (
                                <section
                                    key={id}
                                    id={`settings-section-${id}`}
                                    className="settings-section"
                                    aria-labelledby={
                                        `settings-section-title-${id}`
                                    }
                                >
                                    <h3
                                        id={`settings-section-title-${id}`}
                                    >
                                        {label}
                                    </h3>

                                    <Component
                                        draft={draft}
                                        setDraft={setDraft}
                                        goalOptions={goalSettings.catalog}
                                    />
                                </section>
                            ),
                        )}

                        <section id="settings-section-assessments" className="settings-section" aria-labelledby="settings-section-title-assessments">
                            <h3 id="settings-section-title-assessments">Assessment history</h3>
                            <p className="settings-help">View the year-by-year proficiency graph below your profile information.</p>
                            <button type="button" disabled={busy || dictionaryBusy} onClick={() => navigateToHistory("history")}>View Assessment History</button>
                            {pendingHistoryNavigation && <div className="settings-close-confirmation" role="alert">
                                <p>You have unsaved settings. Discard them and {pendingHistoryNavigation === "test" ? "open the proficiency test from your profile" : "view your profile assessment history"}?</p>
                                <button type="button" onClick={() => setPendingHistoryNavigation(null)}>Keep editing settings</button>{" "}
                                <button type="button" disabled={busy || dictionaryBusy} onClick={() => {
                                    if (pendingHistoryNavigation === "test") openAssessmentFromSettings(); else openAssessmentHistory();
                                }}>Discard changes and continue</button>
                            </div>}
                            <AssessmentHistory key={user.id} userId={user.id} revision={assessmentRevision} onStart={() => navigateToHistory("test")} />
                        </section>

                        <section
                            id="settings-section-personal-dictionary"
                            className="settings-section"
                            aria-labelledby="settings-section-title-personal-dictionary">
                            <h3 id="settings-section-title-personal-dictionary">
                                Personal dictionary
                            </h3>

                            <p className="settings-help">
                                Manage words you want the spellchecker to recognize.
                            </p>

                            <button
                                ref={dictionaryButton}
                                type="button"
                                disabled={busy}
                                onClick={() => setDictionaryOpen(true)}>
                                Open personal dictionary
                            </button>
                        </section>
                    </fieldset>

                    <section
                        id="settings-section-tutorials"
                        className="settings-section"
                        aria-labelledby="settings-section-title-tutorials">
                        <h3 id="settings-section-title-tutorials">
                            Tutorials
                        </h3>

                        <TutorialMenu
                            onLaunch={launchTutorial}
                            launchDisabled={
                                busy ||
                                dictionaryBusy ||
                                dirty ||
                                dictionaryDirty
                            }
                        />

                        {(dirty || dictionaryDirty) && (
                            <p className="settings-help">
                                Save your settings before starting a tutorial,
                                or close Settings and discard your changes,
                                then reopen this section.
                            </p>
                        )}
                    </section>

                    <section
                        id="settings-section-reset"
                        className="settings-section"
                        aria-labelledby="settings-section-title-reset">
                        <h3 id="settings-section-title-reset">
                            Reset application
                        </h3>

                        <ResetApplicationButton />
                    </section>

                    {remindersLoadError && (
                        <div className="settings-error">
                            <p role="alert">
                                Could not load reminder settings: {remindersLoadError}
                            </p>
                            <button
                                type="button"
                                disabled={busy || remindersLoading}
                                onClick={() => setRemindersRevision((value) => value + 1)}
                            >
                                Retry loading reminders
                            </button>
                        </div>
                    )}

                    {remindersDeliveryError && (
                        <p className="settings-error" role="alert">
                            The last reminder operation failed: {remindersDeliveryError}
                        </p>
                    )}

                    {proficiencyError && (
                        <div className="settings-error">
                            <p role="alert">
                                Could not load the speaking level: {proficiencyError}
                            </p>

                            <button
                                type="button"
                                disabled={busy || proficiencyLoading}
                                onClick={() => {
                                    setProficiencyRevision((value) => value + 1);
                                }}
                            >
                                Retry loading speaking level
                            </button>
                        </div>
                    )}

                    {error && (
                        <p className="settings-error" role="alert">
                            {error}
                        </p>
                    )}

                    {saved && !dirty && (
                        <p role="status">Settings saved.</p>
                    )}
                </form>
            </div>
            {!dictionaryOpen && (dirty || busy) && (
                <footer className="settings-save-footer">
                    <div className="settings-save-bar">
            <span role="status">
                {busy ? "Saving your changes…" : "You have unsaved changes."}
            </span>

                        <button
                            type="submit"
                            form="application-settings-form"
                            disabled={busy || remindersLoading || proficiencyLoading}
                        >
                            {busy ? "Saving…" : "Save changes"}
                        </button>
                    </div>
                </footer>
            )}
        </SettingsModal>
    );
}