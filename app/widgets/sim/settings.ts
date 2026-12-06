// The sandbox's settings and the scenario they make. Defaults are
// `cambiumdb-sim replay --seed N`'s: sim_config and standard_faults in
// cambiumdb crates/sim/src/real.rs at tag wasm-v0.1.0 (commit 9327947).
import {
    type RunSpec,
    type Scenario,
    toEngineJson,
} from '~/widgets/sim/scenario'

export type Latency = NonNullable<RunSpec['latency']>
export type FaultRates = NonNullable<RunSpec['fault_rates']>

export type Settings = {
    seed: number
    latency: Latency
    zombie: boolean
    ops: number
    crash_rate: number
    pause_rate: number
    fault_rates: FaultRates
}

export const DEFAULT_SETTINGS: Settings = {
    seed: 7,
    latency: 's3-standard',
    zombie: false,
    ops: 200,
    crash_rate: 0.002,
    pause_rate: 0.03,
    fault_rates: {
        put_lands_but_ambiguous: 0.02,
        put_ambiguous_not_landed: 0.02,
        transient: 0.02,
        stall: 0.002,
        corrupt_checkpoint: 0,
    },
}

export const MAX_OPS = 200

/**
 * Every sandbox run stops at this many engine steps. Without it, a high
 * crash rate never settles (owners crash faster than they recover) and the
 * engine keeps every dead owner until the browser's 4 GB wasm heap runs
 * out. Normal runs end in a few hundred to a few thousand steps.
 */
export const SANDBOX_MAX_STEPS = 20_000

const rate = (v: number) =>
    Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0

/** Every field in the range the engine and the page accept. */
export function clampSettings(s: Settings): Settings {
    const fr = s.fault_rates
    return {
        ...s,
        seed: Number.isFinite(s.seed)
            ? Math.min(Number.MAX_SAFE_INTEGER, Math.max(0, Math.floor(s.seed)))
            : 0,
        ops: Number.isFinite(s.ops)
            ? Math.min(MAX_OPS, Math.max(1, Math.floor(s.ops)))
            : DEFAULT_SETTINGS.ops,
        crash_rate: rate(s.crash_rate),
        pause_rate: rate(s.pause_rate),
        fault_rates: {
            put_lands_but_ambiguous: rate(fr.put_lands_but_ambiguous),
            put_ambiguous_not_landed: rate(fr.put_ambiguous_not_landed),
            transient: rate(fr.transient),
            stall: rate(fr.stall),
            corrupt_checkpoint: rate(fr.corrupt_checkpoint),
        },
    }
}

/**
 * The scenario for `s`, naming only what differs from the CLI preset (plus
 * the sandbox's step cap), so the default run is `{ seed, max_steps }`. The engine takes the fault
 * rates as a set of five, so one change emits all five.
 */
export function settingsToScenario(input: Settings): Scenario {
    const s = clampSettings(input)
    const d = DEFAULT_SETTINGS
    const run: RunSpec = { seed: s.seed, max_steps: SANDBOX_MAX_STEPS }
    if (s.latency !== d.latency) run.latency = s.latency
    if (s.zombie !== d.zombie) run.zombie = s.zombie
    if (s.ops !== d.ops) run.ops = s.ops
    if (s.crash_rate !== d.crash_rate) run.crash_rate = s.crash_rate
    if (s.pause_rate !== d.pause_rate) run.pause_rate = s.pause_rate
    const fr = s.fault_rates
    if (
        (Object.keys(fr) as (keyof FaultRates)[]).some(
            k => fr[k] !== d.fault_rates[k]
        )
    ) {
        run.fault_rates = fr
    }
    return { sim: '0.1', schema: 1, run, overrides: [] }
}

/** The scenario as a file for `cambiumdb-sim replay --scenario`. */
export function scenarioFile(s: Scenario): string {
    return JSON.stringify(JSON.parse(toEngineJson(s)), null, 2) + '\n'
}

/** The command that replays a saved `scenario.json` in a cambiumdb checkout. */
export function cliCommand(): string {
    return 'cargo run --release -p cambiumdb-sim -- replay --scenario scenario.json'
}

/**
 * Whether crash and pause buttons work now. Not before the first step (an
 * action at step 0 fires inside step 1, so nothing would change on screen
 * and repeated presses would stack), and not after the main stage, where the
 * engine ignores actions.
 */
export function actionsEnabled(
    status: string,
    snapshot: { n: number; stage: string } | undefined
): boolean {
    return (
        status === 'ready' &&
        !!snapshot &&
        snapshot.n > 0 &&
        snapshot.stage === 'main'
    )
}
