import { expect, test } from 'vitest'
import { SimRunner } from '~/widgets/sim/runner'
import { GUIDED, guided } from '~/widgets/sim/scenarios'
import { nodeSim } from '~/widgets/sim/test-engine'

test('there is at least the zombie scenario', () => {
    expect(Object.keys(GUIDED)).toContain('zombie-fenced')
    expect(() => guided('nope')).toThrow(/unknown guided scenario "nope"/)
})

for (const g of Object.values(GUIDED)) {
    test(`${g.id}: captions sit on the steps they describe`, () => {
        const runner = new SimRunner(nodeSim(), g.scenario)
        while (runner.next()) {
            // to the end
        }
        const snap = runner.snapshot()
        expect(snap.overrides.every(o => o.state === 'applied')).toBe(true)
        expect(runner.steps.at(-1)!.events).toContainEqual({
            kind: 'finished',
            ok: true,
            hit_step_cap: false,
        })
        expect(g.captions.length).toBeGreaterThan(3)
        let last = 0
        for (const c of g.captions) {
            expect(c.n, c.text).toBeGreaterThan(last)
            last = c.n
            const step = runner.steps[c.n - 1]
            const match = step.events.some(
                e =>
                    e.kind === c.expect &&
                    (c.owner === undefined ||
                        ('owner' in e && e.owner === c.owner))
            )
            expect(match, `step ${c.n}: ${c.expect} (${c.text})`).toBe(true)
        }
        runner.free()
    })
}
