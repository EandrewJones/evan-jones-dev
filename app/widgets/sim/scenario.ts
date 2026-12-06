import type { FaultName, KeyClass, PhaseName, ReqOp } from '~/widgets/sim/types'

/**
 * Engine versions the site can run. Each scenario names one, so a post keeps
 * replaying exactly as written after a newer package is installed beside it
 * (see `load.ts`).
 */
export type SimVersion = '0.1'

/** The engine's scenario `run` block, flat form (cambiumdb scenario.rs). */
export type RunSpec = {
    seed: number
    latency?: 's3-standard' | 's3-express' | 'seaweedfs-local'
    faults?: 'standard' | 'checkpoint-damage'
    zombie?: boolean
    clients?: number
    ops?: number
    paths?: number
    crash_rate?: number
    pause_rate?: number
    fault_rates?: {
        put_lands_but_ambiguous: number
        put_ambiguous_not_landed: number
        transient: number
        stall: number
        corrupt_checkpoint: number
    }
    max_resubmits?: number
    max_steps?: number
}

export type RequestMatch =
    | { owner: number; req: number }
    | { owner?: number; class: KeyClass; op: ReqOp; nth: number }

export type Action =
    | { crash: { owner: number } }
    | { pause: { owner: number; for_us: number } }

export type Override =
    | {
          request: RequestMatch
          force: FaultName
          stall_us?: number
          byte?: number
      }
    | ({
          when: { step: number } | { phase: { owner: number; is: PhaseName } }
      } & Action)

export type Scenario = {
    sim: SimVersion
    schema: 1
    run: RunSpec
    overrides: Override[]
}

/** The JSON `SimSession` and `cambiumdb-sim replay --scenario` read. */
export function toEngineJson(s: Scenario): string {
    return JSON.stringify({
        schema: s.schema,
        run: s.run,
        overrides: s.overrides,
    })
}

/** `s` plus a crash or pause right after scheduler step `atSimStep`. */
export function withAction(
    s: Scenario,
    atSimStep: number,
    action: Action
): Scenario {
    return {
        ...s,
        overrides: [...s.overrides, { when: { step: atSimStep }, ...action }],
    }
}

/** `s` with request `req` of `owner` forced to `force`. */
export function withForcedFault(
    s: Scenario,
    owner: number,
    req: number,
    force: FaultName
): Scenario {
    return {
        ...s,
        overrides: [...s.overrides, { request: { owner, req }, force }],
    }
}
