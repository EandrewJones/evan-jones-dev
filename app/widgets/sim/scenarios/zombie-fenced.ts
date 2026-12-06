import type { GuidedScenario } from '~/widgets/sim/scenarios'

// Checked against cambiumdb-wasm 0.1.0 (cambiumdb tag wasm-v0.1.0): the
// caption test in scenarios.test.ts runs it.
const zombieFenced: GuidedScenario = {
    id: 'zombie-fenced',
    title: 'A zombie owner is fenced out',
    intro: 'Owner 0 starts serving, then freezes for 20 seconds with a write in flight. A replacement takes over. When owner 0 wakes up, it still thinks it owns the log.',
    scenario: {
        sim: '0.1',
        schema: 1,
        run: { seed: 1, ops: 20, crash_rate: 0, pause_rate: 0 },
        overrides: [
            { when: { step: 26 }, pause: { owner: 0, for_us: 20_000_000 } },
        ],
    },
    captions: [
        {
            n: 13,
            expect: 'phase_changed',
            owner: 0,
            text: 'Owner 0 claims epoch 1 with a create-only put.',
        },
        {
            n: 24,
            expect: 'phase_changed',
            owner: 0,
            text: 'log/1 is empty, so that is the end of the log. Owner 0 writes its fence there.',
        },
        {
            n: 25,
            expect: 'phase_changed',
            owner: 0,
            text: 'The fence is in. Owner 0 is serving.',
        },
        {
            n: 26,
            expect: 'paused',
            owner: 0,
            text: 'Owner 0 sends its first batch to log/2, then freezes, like a long GC pause. Owner 1 starts to replace it.',
        },
        {
            n: 27,
            expect: 'held',
            owner: 0,
            text: "The put comes back ambiguous; it didn't land. Owner 0 is frozen, so the answer waits.",
        },
        {
            n: 29,
            expect: 'phase_changed',
            owner: 1,
            text: 'Owner 1 claims epoch 2.',
        },
        {
            n: 39,
            expect: 'phase_changed',
            owner: 1,
            text: 'Owner 1 replays log/1 and finds log/2 empty. It writes its own fence at log/2.',
        },
        {
            n: 64,
            expect: 'phase_changed',
            owner: 1,
            text: "Owner 1's fence lands in log/2. Owner 1 is serving.",
        },
        {
            n: 65,
            expect: 'resumed',
            owner: 0,
            text: '20 seconds later, owner 0 wakes up. It still thinks it owns the log.',
        },
        {
            n: 66,
            expect: 'request_sent',
            owner: 0,
            text: 'Its put to log/2 was ambiguous, so it applies the slot rule: read log/2 back.',
        },
        {
            n: 75,
            expect: 'closed',
            owner: 0,
            text: 'log/2 holds a newer epoch. Owner 0 has been replaced: it closes as fenced and answers every waiting op "not committed", so clients resubmit them.',
        },
        {
            n: 94,
            expect: 'acked',
            owner: 1,
            text: 'The resubmitted ops reach owner 1, which writes its first batch to log/3. Each op is decided once: committed, or a conflict on a condition that no longer holds.',
        },
        {
            n: 113,
            expect: 'quiesced',
            text: 'All work is done. The simulator starts one more owner to check the log recovers.',
        },
        {
            n: 155,
            expect: 'finished',
            text: 'Owner 2 recovers and fences at log/6. All ten invariants hold: nothing lost, nothing committed twice.',
        },
    ],
}

export default zombieFenced
