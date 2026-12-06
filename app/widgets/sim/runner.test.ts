import { expect, test } from 'vitest'
import { loadSim, SimLoadError } from '~/widgets/sim/load'
import { SimRunner } from '~/widgets/sim/runner'
import { type Scenario, withAction } from '~/widgets/sim/scenario'
import { nodeSim } from '~/widgets/sim/test-engine'

const seed7: Scenario = {
    sim: '0.1',
    schema: 1,
    run: { seed: 7 },
    overrides: [],
}
const seed1: Scenario = {
    sim: '0.1',
    schema: 1,
    run: { seed: 1, ops: 20, crash_rate: 0, pause_rate: 0 },
    overrides: [],
}

function stepTo(runner: SimRunner, simStep: number) {
    while (!runner.finished && runner.snapshot().sim_step < simStep) {
        runner.next()
    }
}

test('steps seed 7 to the end like the native run', () => {
    const runner = new SimRunner(nodeSim(), seed7)
    while (runner.next()) {
        // step to the end
    }
    expect(runner.steps).toHaveLength(249)
    expect(runner.finished).toBe(true)
    expect(runner.next()).toBeUndefined()
    const last = runner.steps.at(-1)!
    expect(last.events).toContainEqual({
        kind: 'finished',
        ok: true,
        hit_step_cap: false,
    })
    runner.free()
})

test('goTo back gives the same snapshot as stepping forward', () => {
    const runner = new SimRunner(nodeSim(), seed7)
    runner.goTo(120)
    const a = runner.snapshot()
    const history = JSON.stringify(runner.steps)
    runner.goTo(60)
    expect(runner.snapshot().n).toBe(60)
    expect(runner.steps).toHaveLength(60)
    while (runner.snapshot().n < 120) runner.next()
    expect(runner.snapshot()).toEqual(a)
    expect(JSON.stringify(runner.steps)).toBe(history)
    runner.free()
})

test('back after an action', () => {
    let runner = new SimRunner(nodeSim(), seed1)
    stepTo(runner, 26)
    runner = runner.withScenario(
        withAction(runner.scenario, 26, {
            pause: { owner: 0, for_us: 20_000_000 },
        })
    )
    runner.goTo(80)
    const b = runner.snapshot()
    expect(b.overrides[0]).toEqual({
        index: 0,
        state: 'applied',
        sim_step: 26,
    })
    runner.goTo(40)
    runner.goTo(80)
    expect(runner.snapshot()).toEqual(b)
    runner.free()
})

test('an action leaves earlier steps unchanged', () => {
    const plain = new SimRunner(nodeSim(), seed1)
    stepTo(plain, 26)
    const paused = new SimRunner(
        nodeSim(),
        withAction(seed1, 26, { pause: { owner: 0, for_us: 20_000_000 } })
    )
    paused.goTo(plain.steps.length)
    // The action runs at the end of step 26, after that step's own events.
    const before = plain.steps.length - 1
    expect(JSON.stringify(paused.steps.slice(0, before))).toBe(
        JSON.stringify(plain.steps.slice(0, before))
    )
    const own = plain.steps[before].events
    expect(paused.steps[before].events.slice(0, own.length)).toEqual(own)
    expect(paused.steps[before].events.slice(own.length)).toContainEqual({
        kind: 'paused',
        owner: 0,
        until_us: 20_121_070,
        forced: true,
    })
    plain.free()
    paused.free()
})

test('load failure', async () => {
    await expect(
        loadSim('0.1', () => Promise.reject(new Error('offline')))
    ).rejects.toThrow(SimLoadError)
    await expect(
        loadSim('0.1', () => Promise.reject(new Error('offline')))
    ).rejects.toThrow(/simulator could not load/)
    const wrongSchema = {
        default: () => Promise.resolve(),
        SimSession: class {},
        schema_version: () => 2,
    }
    await expect(
        loadSim('0.1', () => Promise.resolve(wrongSchema as never))
    ).rejects.toThrow(/version/)
})

test('free twice is harmless, and a rejected scenario leaves the runner usable', () => {
    const runner = new SimRunner(nodeSim(), seed7)
    runner.goTo(5)
    expect(() =>
        runner.withScenario({ ...seed7, run: { seed: 1e20 } })
    ).toThrow()
    runner.next()
    expect(runner.n).toBe(6)
    runner.free()
    expect(() => runner.free()).not.toThrow()
})
