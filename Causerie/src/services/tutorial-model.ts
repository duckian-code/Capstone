export const LESSONS = [
    "translation",
    "teacher",
    "hint",
    "sticky",
    "goals",
    "reminders",
    "spelling",
    "profile",
    "settings",
    "voice",
] as const;
export type Lesson = typeof LESSONS[number];
export type Outcome = 'pending' | 'completed' | 'skipped';
export interface TutorialProgress {
    version: 1;
    cursor: Lesson | null;
    phase: "intro" | "practice" | "waiting";
    steps: Record<Lesson, Outcome>;
    exchanges: number;
    lastResolved: number;
    // ID deduplication prevents retries/history reloads from advancing the tour.
    exchangeIds: string[];
    noticeSeen: boolean;
    firstUserMessageId?: string;
    feedbackCueShown?: boolean;
}
export function initialProgress(legacy = false): TutorialProgress {
    return { version: 1, cursor: legacy ? null : "translation", phase: "intro", steps: Object.fromEntries(LESSONS.map(id => [id, legacy ? 'skipped' : 'pending'])) as Record<Lesson, Outcome>, exchanges: 0, lastResolved: 0, exchangeIds: [], noticeSeen: legacy };
}
export function parseProgress(raw: string): TutorialProgress {
    const value = JSON.parse(raw) as TutorialProgress;
    if (value.version !== 1 || !LESSONS.every(id => ['pending','completed','skipped'].includes(value.steps?.[id])) ||
        !Number.isSafeInteger(value.exchanges) || value.exchanges < 0 || !Number.isSafeInteger(value.lastResolved) ||
        value.lastResolved < 0 || value.lastResolved > value.exchanges || !Array.isArray(value.exchangeIds) ||
        !value.exchangeIds.every(id => typeof id === 'string') || typeof value.noticeSeen !== 'boolean') {
        throw new Error('Tutorial progress could not be read. Retry without resetting your progress.');
    }
    // Old saved progress has no presentation cursor. Preserve all outcomes.
    if (value.cursor === undefined) value.cursor = nextLesson(value) ?? null;
    if (value.phase === undefined) value.phase = 'intro';
    if ((value.cursor !== null && !LESSONS.includes(value.cursor)) ||
        !['intro', 'practice', 'waiting'].includes(value.phase)) {
        throw new Error('Tutorial progress could not be read.');
    }
    return value;
}
export function nextLesson(state: TutorialProgress): Lesson | undefined { return LESSONS.find(id => state.steps[id] === 'pending'); }
export function settle(state: TutorialProgress, id: Lesson, outcome: Exclude<Outcome, 'pending'>): TutorialProgress {
    const current = state.cursor === id;
    if (state.steps[id] !== 'pending' && !current) return state;
    const steps = state.steps[id] === 'pending' ? { ...state.steps, [id]: outcome } : state.steps;
    if (!current) return { ...state, steps };
    return { ...state, steps, cursor: LESSONS.find(key => steps[key] === 'pending') ?? null,
        phase: LESSONS.indexOf(id) >= 6 ? 'intro' : 'waiting', lastResolved: state.exchanges };
}
export function exchange(state: TutorialProgress, id: string): TutorialProgress {
    if (state.exchangeIds.includes(id) || !nextLesson(state)) return state;
    return { ...state, exchanges: state.exchanges + 1,
        phase: state.phase === 'waiting' ? 'intro' : state.phase,
        exchangeIds: [...state.exchangeIds.slice(-2047), id] };
}
export function eligible(state: TutorialProgress): boolean {
    return state.cursor !== null && state.phase !== 'waiting';
}
export function beginPractice(state: TutorialProgress): TutorialProgress {
    return state.cursor ? { ...state, phase: 'practice' } : state;
}
export function navigate(state: TutorialProgress, direction: -1 | 1): TutorialProgress {
    if (!state.cursor) return state;
    const index = LESSONS.indexOf(state.cursor);
    if (direction === -1) return { ...state, cursor: LESSONS[Math.max(0, index - 1)], phase: 'intro' };
    // Waiting already points at the next lesson; Next reveals it rather than skipping it.
    if (state.phase === 'waiting') return { ...state, phase: 'intro' };
    const steps = state.steps[state.cursor] === 'pending'
        ? { ...state.steps, [state.cursor]: 'skipped' as const } : state.steps;
    return { ...state, steps, cursor: LESSONS[index + 1] ?? null, phase: 'intro', lastResolved: state.exchanges };
}
export const LABELS: Record<Lesson, string> = {
    translation: 'Look up a word', hint: 'Understand a phrase', teacher: 'Get help with a reply', sticky: 'Keep a useful note',
    goals: 'Choose a learning goal', reminders: 'Set a practice reminder', spelling: 'Check spelling', profile: 'User settings', settings: 'Application settings', voice: 'Explore vocal threads',
};