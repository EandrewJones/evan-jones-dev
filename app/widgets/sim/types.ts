// The JSON the CambiumDB simulator emits, schema 1: steps, events and
// snapshots. Mirrors "Contract with the page" in cambiumdb's
// docs/superpowers/specs/2026-12-03-sim-stepping-api-design.md and
// crates/sim/src/stepping/{event,snapshot}.rs, checked at tag wasm-v0.1.0
// (commit 9327947). Fields the engine adds later without a schema bump are
// ignored here.

export const SCHEMA_VERSION = 1

export type PhaseName =
    | 'claim_epoch'
    | 'load_checkpoint'
    | 'probe_tail'
    | 'write_fence'
    | 'serving'
    | 'closed'

export const PHASE_NAMES: readonly PhaseName[] = [
    'claim_epoch',
    'load_checkpoint',
    'probe_tail',
    'write_fence',
    'serving',
    'closed',
]

export type StartCause =
    | 'initial'
    | 'zombie'
    | 'restart'
    | 'pause_replacement'
    | 'final'
export type ReqOp = 'put' | 'get' | 'list'
export type KeyClass = 'epoch' | 'log' | 'ckpt' | 'blob' | 'other'
export type FaultName =
    | 'none'
    | 'lands_but_ambiguous'
    | 'ambiguous_not_landed'
    | 'transient'
    | 'stall'
    | 'corrupt_checkpoint'
export type AckOutcome = 'committed' | 'conflict' | 'not_committed' | 'unknown'

/** A reply's result, flattened into the `reply` event. */
export type ReplyResult =
    | { result: 'created' }
    | { result: 'already_exists' }
    | { result: 'found'; bytes: number }
    | { result: 'not_found' }
    | { result: 'listed'; keys: string[] }
    | { result: 'ambiguous'; landed: boolean }
    | { result: 'transient' }

export type SimEvent =
    | { kind: 'owner_started'; owner: number; cause: StartCause }
    | {
          kind: 'submitted'
          owner: number
          tag: number
          op_id: string
          paths: string[]
          resubmit: boolean
      }
    | { kind: 'lost'; tag: number }
    | {
          kind: 'resubmit_scheduled'
          tag: number
          new_tag: number
          at_us: number
      }
    | {
          kind: 'request_sent'
          owner: number
          req: number
          op: ReqOp
          class: KeyClass
          number: number | null
          key: string
          bytes: number
          due_us: number
          planned_fault: FaultName
          forced: boolean
      }
    | ({
          kind: 'reply'
          owner: number
          req: number
          key: string
          created: boolean
          delivered: boolean
      } & ReplyResult)
    | { kind: 'timer_fired'; owner: number; delivered: boolean }
    | { kind: 'held'; owner: number; until_us: number }
    | {
          kind: 'phase_changed'
          owner: number
          from: string
          to: string
          epoch: number
      }
    | {
          kind: 'acked'
          owner: number
          tag: number
          op_id: string
          outcome: AckOutcome
          seq: number | null
      }
    | { kind: 'closed'; owner: number; reason: string }
    | {
          kind: 'checkpoint_skipped'
          owner: number
          segment: number
          reason: string
      }
    | { kind: 'crashed'; owner: number; forced: boolean }
    | { kind: 'paused'; owner: number; until_us: number; forced: boolean }
    | { kind: 'resumed'; owner: number }
    | { kind: 'override_applied'; index: number }
    | {
          kind: 'invariant_broken'
          id: number
          detail: string
          at: 'per_step' | 'end'
      }
    | { kind: 'quiesced'; reason: 'drained' | 'step_cap' | 'violation' }
    | { kind: 'finished'; ok: boolean; hit_step_cap: boolean }

export type EventKind = SimEvent['kind']

export type Step = {
    /** Run steps from 1: the page's position. */
    n: number
    /** The scheduler's step count (the CLI's "step N"). */
    sim_step: number
    now_us: number
    events: SimEvent[]
}

export type OwnerStatus =
    | { state: 'live' }
    | { state: 'paused'; until_us: number }
    | { state: 'crashed' }
    | { state: 'closed'; reason: string }

export type OwnerView = {
    owner: number
    instance: string
    epoch: number
    phase: PhaseName
    status: OwnerStatus
    inflight: number
    open_submissions: number
    last_seq: number
    last_segment: number
    is_final: boolean
}

export type LogSlot = {
    segment: number
    epoch: number
    writer_owner: number | null
    first_seq: number
    last_seq: number
    entries: number
    fence: boolean
    bytes: number
    landed_at_us: number
}

export type InflightView = {
    owner: number
    req: number
    op: ReqOp
    class: KeyClass
    key: string
    issued_us: number
    due_us: number
    stale: boolean
    planned_fault: FaultName
    forced: boolean
}

export type AckSummary = {
    committed: number
    conflict: number
    not_committed: number
    unknown: number
    lost: number
    recent: SimEvent[]
}

export type InvariantStatus = {
    per_step: { id: number; detail: string } | null
    end:
        | { state: 'pending' }
        | { state: 'ok' }
        | { state: 'violated'; id: number; detail: string }
}

export type OverrideStatus =
    | { index: number; state: 'pending' }
    | { index: number; state: 'applied'; sim_step: number }
    | { index: number; state: 'inapplicable'; sim_step: number; why: string }

export type Snapshot = {
    schema: number
    n: number
    sim_step: number
    now_us: number
    stage: 'main' | 'final' | 'finished'
    owners: OwnerView[]
    log: LogSlot[]
    checkpoints: { segment: number; damaged: boolean }[]
    epochs: number[]
    blobs: number
    inflight: InflightView[]
    acks: AckSummary
    invariants: InvariantStatus
    overrides: OverrideStatus[]
}
