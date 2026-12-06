import { expect, test } from 'vitest'
import {
    type Scenario,
    toEngineJson,
    withAction,
    withForcedFault,
} from '~/widgets/sim/scenario'
import { nodeSim } from '~/widgets/sim/test-engine'

const base: Scenario = {
    sim: '0.1',
    schema: 1,
    run: { seed: 7 },
    overrides: [],
}

test('toEngineJson drops sim and parses in a real session', () => {
    const json = toEngineJson(base)
    expect(JSON.parse(json)).not.toHaveProperty('sim')
    const session = new (nodeSim().SimSession)(json)
    expect(session.step()).toBeDefined()
    session.free()
})

test('withAction appends a step-triggered action without mutating', () => {
    const crashed = withAction(base, 12, { crash: { owner: 0 } })
    expect(base.overrides).toEqual([])
    expect(crashed.overrides).toEqual([
        { when: { step: 12 }, crash: { owner: 0 } },
    ])
    const paused = withAction(crashed, 30, {
        pause: { owner: 1, for_us: 5_000_000 },
    })
    expect(paused.overrides).toHaveLength(2)
    expect(paused.overrides[1]).toEqual({
        when: { step: 30 },
        pause: { owner: 1, for_us: 5_000_000 },
    })
    expect(() => new (nodeSim().SimSession)(toEngineJson(paused))).not.toThrow()
})

test('withForcedFault pins one request', () => {
    const forced = withForcedFault(base, 0, 5, 'lands_but_ambiguous')
    expect(base.overrides).toEqual([])
    expect(forced.overrides).toEqual([
        { request: { owner: 0, req: 5 }, force: 'lands_but_ambiguous' },
    ])
    expect(() => new (nodeSim().SimSession)(toEngineJson(forced))).not.toThrow()
})
