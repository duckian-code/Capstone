import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
import { createActor, SimulatedClock } from 'xstate';
const source = readFileSync(new URL('../src/state/mascotMachine.ts', import.meta.url), 'utf8');
const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext } });
const js = outputText.replaceAll('"xstate"', JSON.stringify(import.meta.resolve('xstate')));
const { mascotMachine } = await import(`data:text/javascript;base64,${Buffer.from(js).toString('base64')}`);
function start() { const clock = new SimulatedClock(); const actor = createActor(mascotMachine, { clock }).start(); return { actor, clock }; }
test('short replies remain speaking for two seconds', () => {
 const {actor,clock}=start(); actor.send({type:'SUBMIT'});actor.send({type:'RESPONSE_STARTED'});actor.send({type:'STREAM_DONE'});
 clock.increment(1999);assert.equal(actor.getSnapshot().value,'respond');clock.increment(1);assert.equal(actor.getSnapshot().value,'idle');actor.stop();
});
test('long replies remain speaking until finished', () => {
 const {actor,clock}=start();actor.send({type:'SUBMIT'});actor.send({type:'RESPONSE_STARTED'});clock.increment(3000);
 assert.equal(actor.getSnapshot().value,'respond');actor.send({type:'STREAM_DONE'});assert.equal(actor.getSnapshot().value,'idle');actor.stop();
});
test('teacher answer speaks for two seconds without interfering with a pending reply', () => {
 const {actor,clock}=start();actor.send({type:'TEACHER_RESPONSE'});assert.equal(actor.getSnapshot().value,'respond');clock.increment(2000);assert.equal(actor.getSnapshot().value,'idle');
 actor.send({type:'SUBMIT'});actor.send({type:'TEACHER_RESPONSE'});assert.equal(actor.getSnapshot().value,'wait');actor.stop();
});
test('cancelled timers cannot reset a new request', () => {
 const {actor,clock}=start();actor.send({type:'TEACHER_RESPONSE'});clock.increment(500);actor.send({type:'REQUEST_CANCELLED'});actor.send({type:'SUBMIT'});clock.increment(2000);assert.equal(actor.getSnapshot().value,'wait');actor.stop();
});
