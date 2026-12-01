# Onboarding guidance refresh

## Scope
Replace the main feature lessons' practice modals with guidance on the live application. Preserve essentials setup and the final “More ways to learn” checklist (spelling, profile, settings, voice). Retain the application’s existing colors, typography, borders, and rounded controls.

## Agreed interaction
Each feature first appears as a small introduction with Try it and Skip. Sending messages does not dismiss this introduction. Try it activates a spotlight on the actual feature and a short bold instruction. The spotlight remains until the action succeeds or the user skips it; failed operations do not complete lessons. For stickies, highlight the latest available Dot message with “Highlight a word to make a note!”. Selection actions and the resulting editor or tool must remain usable.

After a lesson completes or is skipped, introduce the next feature after the next user-sent message, without the existing extra-message delays. Count each successfully saved user message once, including retries; assistant replies and history reloads do not count as turns. The first introduction remains available with the introductory conversation. Do not accumulate turns into a burst of feature introductions.

## Navigation
Show a compact counter and Back/Next controls at the bottom right while onboarding is active. Display the number of remaining steps. Back revisits guidance without undoing saved completion or feature data. Next explicitly skips an unfinished lesson and immediately opens the next introduction, allowing manual navigation without another message. Completed lessons remain completed when revisited. The final checklist retains its existing actions and completion behavior.

## Approach
Extend the existing tutorial state and action-completion events, and add an overlay anchored to real interface elements. This reuses the existing feature behavior and saved progress. Keeping the duplicate practice modal would conflict with the requested live interaction; a separate tour library would duplicate the existing lesson lifecycle without a clear benefit.

## Implementation details
Persist the current lesson and introduction/practice phase with backward-compatible loading of existing progress. Keep replay isolated from original completion. Anchor highlights during resize and scroll, and keep instructions within the viewport. Maintain access to navigation and the highlighted feature’s popovers/dialogs. Respect reduced motion and keyboard focus. On mobile, use the existing navigation to reveal the relevant feature. Preserve existing handling of unavailable text-only lessons in voice threads.

## Verification
Check progression, retries, completion, skipping, Back/Next, persisted/replayed state, and the unchanged final checklist. Verify overlays with the real message selection, tool panels, settings dialogs, and narrow layouts. Run TypeScript and production build checks.
