import { useEffect, useState } from 'react';
import type { ConversationMessage } from '../../data/models/conversation-types';
import { eligible, LABELS, LESSONS, type Lesson } from '../../services/tutorial-model';
import { tutorialAction } from '../../services/tutorial';
import { useTutorial } from './TutorialProvider';
import { useSettings } from '../settings/SettingsMenus';
import { dal } from '../../data/dal';
import { reminders } from '../../services/reminders';
import { TutorialDiscovery } from './TutorialDiscovery';
import { TutorialLayer, TutorialSpotlight } from './TutorialSpotlight';

const COPY: Record<Lesson, string> = {
    translation: 'Highlight a word to look it up!',
    hint: 'Highlight multiple words to request a hint',
    teacher: 'Ask Dot for help with your reply!',
    sticky: 'Highlight a word to make a note!',
    goals: 'Choose a learning goal and save!',
    reminders: 'Choose a practice reminder and save!',
    spelling: 'Check the spelling in your draft.',
    profile: 'Update your profile.',
    settings: 'Explore your preferences.',
    voice: 'Explore voice conversations.',
};
export function TutorialPanel({ messages, threadId, voice, busy, onCreateThread, onAskDot, onShowHistory }: {
    messages: ConversationMessage[]; threadId: string; voice: boolean; busy: boolean;
    onCreateThread: () => void; onAskDot: () => void; onShowHistory: () => void;
}) {
    const store = useTutorial();
    const settings = useSettings();
    const [collapsed, setCollapsed] = useState(false);
    const state = store.state;
    const current = state?.cursor;
    const isDiscovery = !!current && LESSONS.indexOf(current) >= 6;
    const source = [...messages].reverse().find(message => message.role === 'assistant' && message.content.trim());
    useEffect(() => {
        const request = () => { store.reveal(); setCollapsed(false); };
        window.addEventListener('causerie:tutorial-request', request);
        return () => window.removeEventListener('causerie:tutorial-request', request);
    }, [store]);

    function explore(id: Lesson) {
        if (['translation', 'hint', 'sticky'].includes(id)) {
            onShowHistory();
        } else if (id === 'goals' || id === 'reminders') {
            settings.openSection(id);
            if (store.replaying) {
                const done = tutorialAction(id);
                if (id === 'goals') void dal.goals.forUser(settings.user.id).then(value => { if (value.slots.some(Boolean)) done(); }).catch(() => {});
                else void reminders.get(settings.user.id).then(value => { if (value.settings.enabled) done(); }).catch(() => {});
            }
        } else if (id === 'profile') settings.openProfile();
        else if (id === 'settings') settings.openSettings();
        else if (id === 'voice') onCreateThread();
        else if (id === 'teacher') onAskDot();
        else document.querySelector<HTMLTextAreaElement>('.spelling-input textarea')?.focus();
    }
    const available = (id: Lesson) => !voice || !['translation', 'hint', 'sticky', 'spelling'].includes(id);
    const remaining = state ? LESSONS.filter(id => state.steps[id] === 'pending').length : 0;
    if (!state || !current || remaining === 0) return null;
    const due = eligible(state);
    const needsMessage = ['translation', 'hint', 'sticky'].includes(current);
    const usable = available(current) && (!needsMessage || !!source);
    const selector = needsMessage
        ? `[data-tutorial-message="${CSS.escape(source?.id ?? '')}"]`
        : current === 'teacher' ? '.learning-tool-panel:not([hidden]) .cw-ask-dot-body'
        : `#settings-section-${current}`;
    const items = LESSONS.slice(6).filter(id => state.steps[id] === 'pending');
    return <>
        {isDiscovery && due && <TutorialDiscovery items={items} collapsed={collapsed}
            onToggle={() => setCollapsed(value => !value)} available={available} busy={busy || store.busy}
            onExplore={explore} onSkip={id => store.skip(id)} onSkipAll={() => store.skipDiscovery()}
            replaying={store.replaying} onExitReplay={() => store.endReplay()} />}
        <TutorialLayer>
            {!isDiscovery && due && state.phase === 'intro' && <aside className="tutorial-coach tutorial-introduction" aria-label="Feature introduction">
                <strong>{LABELS[current]}</strong>
                <p>{usable ? COPY[current] : voice ? 'Try this in a written thread.' : 'A message from Dot is needed to try this.'}</p>
                <div className="tutorial-coach-actions">
                    <button type="button" disabled={!usable || busy || store.busy} onClick={() => { store.beginPractice(); explore(current); }}>Try it</button>
                    <button type="button" disabled={store.busy} onClick={() => store.skip(current)}>Skip</button>
                </div>
            </aside>}
            {!isDiscovery && due && state.phase === 'practice' && <TutorialSpotlight key={`${threadId}:${current}`}
                noteEditorInstruction={current === "sticky" ? "Click anywhere outside the note or the × to save your note" : undefined}
                selector={selector} extraSelector={current === "translation" ? ".learning-tool-panel:not([hidden]) .dictionary-result" : undefined} instruction={COPY[current]} onSkip={() => store.skip(current)} onReveal={() => explore(current)} />}
            <nav className="tutorial-progress" aria-label="Onboarding progress">
                <span role="status"><strong>{remaining}</strong> {remaining === 1 ? 'step' : 'steps'} left</span>
                <button type="button" disabled={LESSONS.indexOf(current) === 0 || store.busy} onClick={() => store.navigate(-1)}>Back</button>
                <button type="button" disabled={store.busy} onClick={() => store.navigate(1)}>Next</button>
                <button type="button" className="tutorial-exit" onClick={() => store.replaying ? store.endReplay() : store.skipAll()}>
                    {store.replaying ? 'Exit replay' : 'Skip tour'}
                </button>
            </nav>
        </TutorialLayer>
    </>;
}
