import { expect, test } from 'vitest'
import { describeEvent, endSummary, INVARIANTS } from '~/widgets/sim/describe'
import { SimRunner } from '~/widgets/sim/runner'
import type { Scenario } from '~/widgets/sim/scenario'
import { nodeSim } from '~/widgets/sim/test-engine'
import type { SimEvent } from '~/widgets/sim/types'

const scenarios: Scenario[] = [
    { sim: '0.1', schema: 1, run: { seed: 7 }, overrides: [] },
    // cambiumdb crates/sim/tests/scenarios/pause-before-fence.json
    {
        sim: '0.1',
        schema: 1,
        run: { seed: 1, ops: 20, crash_rate: 0, pause_rate: 0 },
        overrides: [
            {
                when: { phase: { owner: 0, is: 'write_fence' } },
                pause: { owner: 0, for_us: 20_000_000 },
            },
        ],
    },
    {
        sim: '0.1',
        schema: 1,
        run: { seed: 1, ops: 20, crash_rate: 0, pause_rate: 0 },
        overrides: [
            { when: { step: 26 }, pause: { owner: 0, for_us: 20_000_000 } },
        ],
    },
    // Lots of faults and crashes, for the rarer kinds.
    {
        sim: '0.1',
        schema: 1,
        run: { seed: 3, zombie: true, crash_rate: 0.01 },
        overrides: [],
    },
]

function run(s: Scenario) {
    const runner = new SimRunner(nodeSim(), s)
    while (runner.next()) {
        // to the end
    }
    return runner
}

test('every event gets a description naming its owner', () => {
    const seen = new Set<string>()
    for (const s of scenarios) {
        const runner = run(s)
        for (const step of runner.steps) {
            for (const e of step.events) {
                seen.add(e.kind)
                const text = describeEvent(e)
                expect(text.length, e.kind).toBeGreaterThan(0)
                if ('owner' in e) {
                    expect(text, JSON.stringify(e)).toContain(
                        `owner ${e.owner}`
                    )
                }
            }
        }
        runner.free()
    }
    // The common kinds, at least, were exercised.
    for (const kind of [
        'owner_started',
        'submitted',
        'request_sent',
        'reply',
        'phase_changed',
        'acked',
        'paused',
        'resumed',
        'closed',
        'finished',
    ]) {
        expect(seen, kind).toContain(kind)
    }
})

test('every event kind has a description', () => {
    const samples: SimEvent[] = [
        { kind: 'lost', tag: 3 },
        { kind: 'resubmit_scheduled', tag: 3, new_tag: 9, at_us: 5000 },
        { kind: 'held', owner: 1, until_us: 9_000_000 },
        { kind: 'crashed', owner: 0, forced: false },
        { kind: 'checkpoint_skipped', owner: 2, segment: 4, reason: 'crc' },
        { kind: 'override_applied', index: 0 },
        { kind: 'invariant_broken', id: 8, detail: 'x', at: 'per_step' },
        { kind: 'quiesced', reason: 'drained' },
        { kind: 'timer_fired', owner: 0, delivered: true },
    ]
    for (const e of samples) expect(describeEvent(e).length).toBeGreaterThan(0)
})

test('ten invariants', () => {
    expect(INVARIANTS.map(i => i.id)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
})

test('end summary of a clean run says it finished', () => {
    const runner = run(scenarios[0])
    expect(endSummary(runner.snapshot())).toMatch(/finished/i)
    runner.free()
})

test('a run stopped at the step cap says so, not that it found a bug', () => {
    const runner = new SimRunner(nodeSim(), {
        sim: '0.1',
        schema: 1,
        run: { seed: 7, crash_rate: 0.2, max_steps: 2000 },
        overrides: [],
    })
    runner.goTo(3000)
    expect(runner.finished).toBe(true)
    const text = endSummary(runner.snapshot(), runner.steps.at(-1))
    expect(text).toMatch(/step cap/)
    expect(text).not.toMatch(/broken/)
    const finished = runner.steps
        .at(-1)!
        .events.find(e => e.kind === 'finished')!
    expect(describeEvent(finished)).toMatch(/step cap/)
    expect(describeEvent(finished)).not.toMatch(/broken/)
    runner.free()
})
