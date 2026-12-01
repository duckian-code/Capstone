# Onboarding Guidance Implementation Plan

> Implement inline using superpowers:executing-plans. User approved the design and requested implementation in the current working application.

**Goal:** Compact, persistent feature introductions and live spotlights with progress navigation.
**Architecture:** Extend the existing persisted tutorial model, use existing successful-action events, and anchor a React overlay to real controls. Keep essentials and discovery unchanged.
**Tech Stack:** React, TypeScript, CSS, existing Tauri persistence.
**Spec:** 2026-12-01-onboarding-guidance-design.md (same directory).

## Constraints
No documentation folders inside Causerie. Preserve current working changes. No new dependency required. Keep the final checklist and essentials. One introduction per saved user turn; pending introductions/practice persist until explicit action.

## Review focus
Retries must not advance twice; revisit must not reset outcomes; dialogs must remain interactive; mobile hidden controls must be revealed; reload must restore introduction/practice.

## Tasks
- [x] Add model tests for pending retention, successful completion, skipping, Back/Next, turn deduplication, and legacy/reload state. Run with Node test runner against TypeScript compiled to temporary JS.
- [x] Extend tutorial-model.ts with cursor/phase and pure beginPractice/navigate helpers. Update tutorial.ts to expose them and preserve replay. Move turn counting in useConversationController.ts to successful user-message persistence. Run model tests.
- [x] Replace TutorialPanel practice modal path with compact introduction and persistent progress controls. Preserve TutorialDiscovery. Add TutorialSpotlight.tsx, target message attributes, and scoped tutorial CSS. Use actual message selection and existing tool/settings components.
- [x] Check responsive anchors, modal layering, hidden tools, failure retention, and replay. Run model tests, TypeScript, production bundling, and diff whitespace checks. Document any unavailable live verification.

## Verification results
- Eight model tests passed using `node tests/tutorial-model.test.mjs`: retention, retry deduplication, turn pacing, navigation, legacy reload, unrelated actions, and final checklist retention.
- TypeScript passed with `npx tsc --noEmit --lib ES2022,DOM` (the project has a pre-existing ES2020 library mismatch in AssessmentDialog).
- `npx vite build` passed; existing bundle-size advisory remains.
- Browser harness verified the actual spotlight/layer components at 900×550 and 390×700, target bounds, popover visibility, click-through to a modal, and Back while the modal is open. Temporary harness removed.
- Live backend feature completion in Tauri remains for an interactive application pass. Existing successful-action hooks are reused.
- Implementation kept in the shared working tree with prior user changes preserved; no commit or branch integration performed.
