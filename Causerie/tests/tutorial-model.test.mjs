import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
const source = readFileSync(new URL('../src/services/tutorial-model.ts', import.meta.url), 'utf8');
const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext } });
const m = await import(`data:text/javascript;base64,${Buffer.from(outputText).toString('base64')}`);
test('introductions persist through sent turns and retries count once', () => {
 let s = m.initialProgress();
 s = m.exchange(s, 'u1'); s = m.exchange(s, 'u1');
 assert.equal(s.exchanges, 1); assert.equal(s.cursor, 'translation'); assert.equal(s.phase, 'intro');
});
test('practice persists until success then waits for one new user turn', () => {
 let s = m.beginPractice(m.initialProgress());
 s = m.exchange(s, 'u1');
 assert.equal(s.phase, 'practice');
 s = m.settle(s, 'translation', 'completed');
 assert.equal(s.cursor, 'teacher'); assert.equal(s.phase, 'waiting');
 s = m.exchange(s, 'u2');
 assert.equal(s.phase, 'intro'); assert.equal(s.cursor, 'teacher');
});
test('Next skips immediately, Back preserves completion and can be practiced again', () => {
 let s = m.navigate(m.initialProgress(), 1);
 assert.equal(s.steps.translation, 'skipped'); assert.equal(s.cursor, 'teacher'); assert.equal(s.phase, 'intro');
 s = m.navigate(s, -1);
 assert.equal(s.steps.translation, 'skipped');
 s = m.beginPractice(s); s = m.settle(s, 'translation', 'completed');
 assert.equal(s.steps.translation, 'skipped'); assert.equal(s.cursor, 'teacher'); assert.equal(s.phase, 'waiting');
});
test('unrelated actions do not dismiss current practice', () => {
 let s = m.beginPractice(m.initialProgress());
 s = m.settle(s, 'goals', 'completed');
 assert.equal(s.cursor, 'translation'); assert.equal(s.phase, 'practice');
});
test('legacy progress upgrades and current practice survives serialization', () => {
 const old = m.initialProgress(); delete old.cursor; delete old.phase;
 assert.equal(m.parseProgress(JSON.stringify(old)).cursor, 'translation');
 const s = m.beginPractice(m.initialProgress());
 assert.equal(m.parseProgress(JSON.stringify(s)).phase, 'practice');
});
test('skipping does not spend accumulated turns on later introductions', () => {
 let s = m.exchange(m.exchange(m.initialProgress(), 'u1'), 'u2');
 s = m.settle(s, 'translation', 'skipped');
 assert.equal(m.eligible(s), false);
 assert.equal(m.exchange(s, 'u3').phase, 'intro');
});
test('discovery checklist stays available as individual items finish', () => {
 let s = m.initialProgress();
 for (const id of m.LESSONS.slice(0, 6)) s = m.settle(s, id, 'skipped');
 s = m.exchange(s, 'u1');
 assert.equal(s.cursor, 'spelling');
 s = m.settle(s, 'spelling', 'completed');
 assert.equal(s.phase, 'intro'); assert.equal(s.cursor, 'profile');
});
test('a revisited completed introduction can be skipped', () => {
 let s = m.navigate(m.navigate(m.initialProgress(), 1), -1);
 s = m.settle(s, 'translation', 'skipped');
 assert.equal(s.cursor, 'teacher');
});
