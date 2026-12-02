import { assign, setup } from "xstate";
import type { SnapshotFrom } from "xstate";

export type MascotEvent =
    | { type: "SUBMIT" }
    | { type: "TEACHER_RESPONSE" }
    | { type: "RESPONSE_STARTED" }
    | { type: "STREAM_DONE" }
    | { type: "REQUEST_FAILED" }
    | { type: "REQUEST_CANCELLED" };

// TODO: either implement concurrent mascot states between threads or cancel and rollback active requests on thread change
export const mascotMachine = setup({
    types: {
        events: {} as MascotEvent,
        context: {} as { minimumElapsed: boolean; replyDone: boolean }
    }
}).createMachine({
    id: "mascot",
    initial: "idle",
    context: { minimumElapsed: false, replyDone: false },

    states: {
        idle: {
            on: { SUBMIT: "wait", TEACHER_RESPONSE: "respond" },
        },

        wait: {
            on: {
                RESPONSE_STARTED: "respond",
                STREAM_DONE: "idle",
                REQUEST_FAILED: "error",
                REQUEST_CANCELLED: "idle" },
        },

        respond: {
            entry: assign({
                minimumElapsed: false,
                replyDone: ({ event }) => event.type === "TEACHER_RESPONSE",
            }),
            after: {
                2000: [
                    { guard: ({ context }) => context.replyDone, target: "idle" },
                    { actions: assign({ minimumElapsed: true }) },
                ],
            },
            on: {
                STREAM_DONE: [
                    { guard: ({ context }) => context.minimumElapsed, target: "idle" },
                    { actions: assign({ replyDone: true }) },
                ],
                // A new request, cancellation, or error supersedes the display hold.
                SUBMIT: "wait",
                REQUEST_FAILED: "error",
                REQUEST_CANCELLED: "idle",
            },
        },

        error: {
            after: { 5000: "idle" }, // after 5 seconds of displaying error, return to idle
            on: { SUBMIT: "wait", REQUEST_CANCELLED: "idle" },
        },
    },
});

export type MascotState = SnapshotFrom<typeof mascotMachine>["value"];