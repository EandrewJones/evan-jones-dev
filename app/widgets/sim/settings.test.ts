import { expect, test } from 'vitest'
import { endSummary } from '~/widgets/sim/describe'
import { SimRunner } from '~/widgets/sim/runner'
import { toEngineJson } from '~/widgets/sim/scenario'
import {
    actionsEnabled,
    clampSettings,
    cliCommand,
    DEFAULT_SETTINGS,
    SANDBOX_MAX_STEPS,
    scenarioFile,
    type Settings,
    settingsToScenario,
} from '~/widgets/sim/settings'
import { nodeSim } from '~/widgets/sim/test-engine'

test('default settings are the CLI preset plus the sandbox step cap', () => {
    expect(settingsToScenario(DEFAULT_SETTINGS)).toEqual({
        sim: '0.1',
        schema: 1,
        run: { seed: 7, max_steps: SANDBOX_MAX_STEPS },
        overrides: [],
    })
    expect(SANDBOX_MAX_STEPS).toBe(20_000)
})

test('changing one fault rate emits all five and nothing else', () => {
    const s = settingsToScenario({
        ...DEFAULT_SETTINGS,
        fault_rates: { ...DEFAULT_SETTINGS.fault_rates, transient: 0.1 },
    })
    expect(s.run).toEqual({
        seed: 7,
        max_steps: SANDBOX_MAX_STEPS,
        fault_rates: {
            put_lands_but_ambiguous: 0.02,
            put_ambiguous_not_landed: 0.02,
            transient: 0.1,
            stall: 0.002,
            corrupt_checkpoint: 0,
        },
    })
})

test('other changed fields appear on their own', () => {
    const s = settingsToScenario({
        ...DEFAULT_SETTINGS,
        latency: 's3-express',
        zombie: true,
        ops: 40,
        crash_rate: 0,
    })
    expect(s.run).toEqual({
        seed: 7,
        max_steps: SANDBOX_MAX_STEPS,
        latency: 's3-express',
        zombie: true,
        ops: 40,
        crash_rate: 0,
    })
})

test('clampSettings keeps every field in range', () => {
    const bad: Settings = {
        ...DEFAULT_SETTINGS,
        seed: -3.7,
        ops: 5000,
        crash_rate: 2,
        pause_rate: -1,
        fault_rates: {
            ...DEFAULT_SETTINGS.fault_rates,
            stall: 1.5,
            transient: Number.NaN,
        },
    }
    const c = clampSettings(bad)
    expect(c.seed).toBe(0)
    expect(c.ops).toBe(200)
    expect(c.crash_rate).toBe(1)
    expect(c.pause_rate).toBe(0)
    expect(c.fault_rates.stall).toBe(1)
    expect(c.fault_rates.transient).toBe(0)
    expect(clampSettings({ ...DEFAULT_SETTINGS, ops: 0 }).ops).toBe(1)
    expect(clampSettings({ ...DEFAULT_SETTINGS, seed: 12.9 }).seed).toBe(12)
    expect(clampSettings({ ...DEFAULT_SETTINGS, seed: 1e21 }).seed).toBe(
        Number.MAX_SAFE_INTEGER
    )
})

test('every settings grid point builds a real session', () => {
    const grid: Settings[] = [DEFAULT_SETTINGS]
    grid.push({ ...DEFAULT_SETTINGS, zombie: true })
    for (const latency of ['s3-express', 'seaweedfs-local'] as const) {
        grid.push({ ...DEFAULT_SETTINGS, latency })
    }
    for (const key of Object.keys(
        DEFAULT_SETTINGS.fault_rates
    ) as (keyof Settings['fault_rates'])[]) {
        for (const v of [0, 0.5]) {
            grid.push({
                ...DEFAULT_SETTINGS,
                fault_rates: { ...DEFAULT_SETTINGS.fault_rates, [key]: v },
            })
        }
    }
    for (const v of [0, 0.5]) {
        grid.push({ ...DEFAULT_SETTINGS, crash_rate: v })
        grid.push({ ...DEFAULT_SETTINGS, pause_rate: v })
    }
    for (const s of grid) {
        const json = toEngineJson(settingsToScenario(s))
        const session = new (nodeSim().SimSession)(json)
        expect(session.step(), json).toBeDefined()
        session.free()
    }
})

test('broken settings still end with a summary', () => {
    const runner = new SimRunner(
        nodeSim(),
        settingsToScenario({ ...DEFAULT_SETTINGS, ops: 20, crash_rate: 1 })
    )
    runner.goTo(SANDBOX_MAX_STEPS + 100)
    expect(runner.finished).toBe(true)
    expect(endSummary(runner.snapshot(), runner.steps.at(-1))).toMatch(
        /step cap/
    )
    runner.free()
})

test('scenario file and CLI command', () => {
    const s = settingsToScenario(DEFAULT_SETTINGS)
    expect(JSON.parse(scenarioFile(s))).toEqual({
        schema: 1,
        run: { seed: 7, max_steps: SANDBOX_MAX_STEPS },
        overrides: [],
    })
    expect(cliCommand()).toBe(
        'cargo run --release -p cambiumdb-sim -- replay --scenario scenario.json'
    )
})

test('actions are offered only once the run has stepped, in its main stage', () => {
    expect(actionsEnabled('ready', { n: 0, stage: 'main' })).toBe(false)
    expect(actionsEnabled('ready', { n: 3, stage: 'main' })).toBe(true)
    expect(actionsEnabled('ready', { n: 300, stage: 'final' })).toBe(false)
    expect(actionsEnabled('error', { n: 3, stage: 'main' })).toBe(false)
    expect(actionsEnabled('ready', undefined)).toBe(false)
})
