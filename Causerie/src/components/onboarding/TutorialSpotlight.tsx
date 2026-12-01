import { useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

// Mount inside the active modal so tutorial controls are not made inert by it.
// A manual popover puts the guidance above the modal without trapping focus.
export function TutorialLayer({ children }: { children: ReactNode }) {
    const [host, setHost] = useState<Element>(document.body);
    const surface = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const update = () => {
            const dialogs = [...document.querySelectorAll('dialog[open]')];
            setHost(dialogs[dialogs.length - 1] ?? document.body);
        };
        update();
        const observer = new MutationObserver(update);
        observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['open'] });
        return () => observer.disconnect();
    }, []);
    useLayoutEffect(() => {
        const node = surface.current;
        if (!node) return;
        // The layer must live inside a modal to remain interactive, but must
        // retain the application palette rather than inherit that modal's
        // local palette (notably the sticky editor's white/red controls).
        const syncTheme = () => {
            const theme = getComputedStyle(document.documentElement);
            for (const property of theme) {
                if (property.startsWith('--color-')) {
                    node.style.setProperty(property, theme.getPropertyValue(property));
                }
            }
        };
        syncTheme();
        const observer = new MutationObserver(syncTheme);
        observer.observe(document.documentElement, { attributes: true });
        if (node.showPopover) node.showPopover();
        return () => {
            observer.disconnect();
            if (node.matches(':popover-open')) node.hidePopover();
        };
    }, [host]);
    return createPortal(<div ref={surface} popover="manual" className="tutorial-layer">{children}</div>, host);
}

type Box = { x: number; y: number; width: number; height: number };
export function TutorialSpotlight({ selector, instruction, onSkip, onReveal, extraSelector, noteEditorInstruction }: {
    selector: string; extraSelector?: string; noteEditorInstruction?: string; instruction: string; onSkip: () => void; onReveal: () => void;
}) {
    const mask = useId().replace(/:/g, '');
    const [editingNote, setEditingNote] = useState(false);
    const [boxes, setBoxes] = useState<Box[]>([]);
    const [tip, setTip] = useState({ left: 12, top: 12 });
    const card = useRef<HTMLElement>(null);
    useEffect(() => {
        let frame = 0;
        let previous = '';
        let firstTarget: Element | null = null;
        const resize = new ResizeObserver(() => schedule());
        if (card.current) resize.observe(card.current);
        const schedule = () => { cancelAnimationFrame(frame); frame = requestAnimationFrame(measure); };
        const measure = () => {
            const dialogs = [...document.querySelectorAll<HTMLDialogElement>('dialog[open]')];
            const dialog = dialogs[dialogs.length - 1];
            setEditingNote(dialog?.matches('.sticky-editor') ?? false);
            const target = dialog ?? document.querySelector<HTMLElement>(selector);
            if (target && target !== firstTarget) {
                if (firstTarget) resize.unobserve(firstTarget);
                firstTarget = target;
                resize.observe(target);
                target.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' });
            }
            const nodes = [target, ...document.querySelectorAll(`.sticky-selection-action${extraSelector ? `, ${extraSelector}` : ''}`)].filter((node): node is Element => !!node);
            const next = nodes.flatMap(node => {
                const rect = node.getBoundingClientRect();
                if (!rect.width || !rect.height || getComputedStyle(node).visibility === 'hidden') return [];
                const x = Math.max(4, rect.left - 6), y = Math.max(4, rect.top - 6);
                return [{ x, y, width: Math.max(0, Math.min(innerWidth - 4, rect.right + 6) - x),
                    height: Math.max(0, Math.min(innerHeight - 4, rect.bottom + 6) - y) }];
            }).filter(box => box.width > 0 && box.height > 0);
            const key = JSON.stringify(next);
            if (key !== previous) { previous = key; setBoxes(next); }
            const anchor = next[0] && { ...next[0], y: Math.min(...next.map(box => box.y)) };
            const width = card.current?.offsetWidth ?? 300, height = card.current?.offsetHeight ?? 100;
            const left = anchor ? Math.max(12, Math.min(innerWidth - width - 12, anchor.x + (anchor.width - width) / 2)) : 12;
            const top = anchor ? (anchor.y >= height + 20 ? anchor.y - height - 10
                : Math.min(innerHeight - height - 85, anchor.y + anchor.height + 10)) : 12;
            setTip(old => old.left === left && old.top === Math.max(12, top) ? old : { left, top: Math.max(12, top) });
        };
        const observer = new MutationObserver(schedule);
        observer.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['open', 'hidden', 'class', 'style'] });
        window.addEventListener('resize', schedule);
        document.addEventListener('scroll', schedule, true);
        document.addEventListener('selectionchange', schedule);
        schedule();
        return () => {
            cancelAnimationFrame(frame); resize.disconnect(); observer.disconnect();
            window.removeEventListener('resize', schedule);
            document.removeEventListener('scroll', schedule, true);
            document.removeEventListener('selectionchange', schedule);
        };
    }, [selector, extraSelector]);
    return <>
        {boxes.length > 0 && <svg className="tutorial-dimmer" aria-hidden="true" width="100%" height="100%">
            <defs><mask id={mask}><rect width="100%" height="100%" fill="white" />
                {boxes.map((box, i) => <rect key={i} {...box} rx="12" fill="black" />)}
            </mask>
                {/* Only draw the outside edges of overlapping highlights. The
                    message outline must never cross a floating selection menu. */}
                {boxes.map((_, i) => <mask key={i} id={`${mask}-edge-${i}`} maskUnits="userSpaceOnUse">
                    <rect width="100%" height="100%" fill="white" />
                    {boxes.map((box, j) => i !== j && <rect key={j} {...box} rx="12"
                        fill="black" stroke="black" strokeWidth="2" />)}
                </mask>)}
            </defs>
            <rect width="100%" height="100%" fill="black" fillOpacity="0.58" mask={`url(#${mask})`} />
            {boxes.map((box, i) => <rect key={i} {...box} rx="12" fill="none" mask={`url(#${mask}-edge-${i})`} className="tutorial-highlight-ring" />)}
        </svg>}
        <aside ref={card} className="tutorial-coach tutorial-spotlight-tip" style={tip} aria-label="Feature instruction">
            <strong role="status">{editingNote && noteEditorInstruction ? noteEditorInstruction : instruction}</strong>
            <div className="tutorial-coach-actions">
                {!boxes.length && <button type="button" onClick={onReveal}>Show feature</button>}
                <button type="button" onClick={onSkip}>Skip</button>
            </div>
        </aside>
    </>;
}
