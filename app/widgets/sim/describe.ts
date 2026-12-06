// Plain-English lines for the simulator's events and end state, checked
// against cambiumdb at tag wasm-v0.1.0 (commit 9327947): event meanings in
// crates/sim/src/stepping/event.rs, invariants in section 5.7 of
// docs/superpowers/specs/2026-11-29-log-engine-slice-1-design.md.
import type { FaultName, SimEvent, Snapshot, Step } from '~/widgets/sim/types'

/** `ns/sim/log/00000000000000000002` → `log/2`. */
export function shortKey(key: string): string {
    const parts = key.split('/').slice(2)
    const last = parts.at(-1)
    if (last && /^\d+$/.test(last)) parts[parts.length - 1] = String(+last)
    if (last && /^[0-9a-f]{64}$/.test(last)) {
        parts[parts.length - 1] = last.slice(0, 8) + '…'
    }
    return parts.join('/') || key
}

/** Microseconds as a short duration: `850 µs`, `18 ms`, `20 s`. */
export function duration(us: number): string {
    if (us < 1000) return `${us} µs`
    if (us < 1_000_000) return `${Math.round(us / 1000)} ms`
    return `${+(us / 1_000_000).toFixed(1)} s`
}

export const FAULT_LABELS: Record<FaultName, string> = {
    none: 'no fault',
    lands_but_ambiguous: 'lands, but reports ambiguous',
    ambiguous_not_landed: 'ambiguous, and does not land',
    transient: 'transient error',
    stall: 'stalls past the 30 s deadline',
    corrupt_checkpoint: 'stored with a flipped byte',
}

const PHASES: Record<string, string> = {
    claim_epoch: 'claiming an epoch',
    load_checkpoint: 'loading a checkpoint',
    probe_tail: 'reading the log tail',
    write_fence: 'writing its fence',
    serving: 'serving',
    closed: 'closed',
}

const phase = (p: string) => PHASES[p] ?? p

const CAUSES: Record<string, string> = {
    initial: 'the first owner',
    zombie: 'a second owner, so the first becomes a zombie',
    restart: 'a replacement after a crash',
    pause_replacement: 'a replacement for a paused owner',
    final: 'the final owner, to check recovery',
}

const OUTCOMES: Record<string, string> = {
    committed: 'committed',
    conflict: 'a conflict',
    not_committed: 'not committed',
    unknown: 'unknown (past its deadline)',
}

/** One line for one event, for the event feed and captions. */
export function describeEvent(e: SimEvent): string {
    switch (e.kind) {
        case 'owner_started':
            return `owner ${e.owner} starts: ${CAUSES[e.cause] ?? e.cause}`
        case 'submitted':
            return `owner ${e.owner} receives op #${e.tag} (${e.paths.join(', ')})${e.resubmit ? ', a resubmission' : ''}`
        case 'lost':
            return `op #${e.tag} is lost: its owner went away before taking it`
        case 'resubmit_scheduled':
            return `the client will resubmit op #${e.tag} as #${e.new_tag}`
        case 'request_sent': {
            const what =
                e.op === 'list'
                    ? `lists ${shortKey(e.key)}`
                    : `${e.op === 'put' ? 'puts' : 'gets'} ${shortKey(e.key)}`
            return `owner ${e.owner} ${what}`
        }
        case 'reply': {
            const key = shortKey(e.key)
            const late = e.delivered ? '' : ' (too late: ignored)'
            switch (e.result) {
                case 'created':
                    return `owner ${e.owner}: ${key} created${late}`
                case 'already_exists':
                    return `owner ${e.owner}: ${key} already exists${late}`
                case 'found':
                    return `owner ${e.owner}: found ${key}${late}`
                case 'not_found':
                    return `owner ${e.owner}: ${key} is empty${late}`
                case 'listed':
                    return `owner ${e.owner}: ${key} lists ${e.keys.length} key${e.keys.length === 1 ? '' : 's'}${late}`
                case 'ambiguous':
                    return `owner ${e.owner}: ${key} came back ambiguous${e.landed ? ' (it did land)' : ' (it did not land)'}${late}`
                case 'transient':
                    return `owner ${e.owner}: ${key} failed, try again${late}`
            }
            // A result added by a later engine version.
            return `reply for ${key}`
        }
        case 'timer_fired':
            return `owner ${e.owner}'s timer fires`
        case 'held':
            return `owner ${e.owner} is paused: input held until ${duration(e.until_us)}`
        case 'phase_changed':
            return e.from === e.to
                ? `owner ${e.owner} moves to epoch ${e.epoch}`
                : `owner ${e.owner}: ${phase(e.from)} → ${phase(e.to)} (epoch ${e.epoch})`
        case 'acked':
            return `owner ${e.owner} acks op #${e.tag}: ${OUTCOMES[e.outcome] ?? e.outcome}${e.seq !== null ? ` at seq ${e.seq}` : ''}`
        case 'closed':
            return `owner ${e.owner} closes: ${e.reason}`
        case 'checkpoint_skipped':
            return `owner ${e.owner} skips checkpoint ${e.segment}: ${e.reason}`
        case 'crashed':
            return `owner ${e.owner} crashes${e.forced ? ' (scenario)' : ''}`
        case 'paused':
            return `owner ${e.owner} pauses until ${duration(e.until_us)}${e.forced ? ' (scenario)' : ''}`
        case 'resumed':
            return `owner ${e.owner} wakes up on its old state`
        case 'override_applied':
            return `scenario step ${e.index + 1} applied`
        case 'invariant_broken':
            return `invariant ${e.id} broken: ${e.detail}`
        case 'quiesced':
            return e.reason === 'drained'
                ? 'all work done; starting a final owner to check recovery'
                : e.reason === 'step_cap'
                  ? 'stopped at the step cap; starting a final owner'
                  : 'stopped on a broken invariant; starting a final owner'
        case 'finished':
            if (e.hit_step_cap) {
                return 'finished at the step cap: the run never settled'
            }
            return e.ok
                ? 'finished: every invariant holds'
                : 'finished with a broken invariant'
    }
}

/** The ten invariants, in plain words. */
export const INVARIANTS: { id: number; text: string }[] = [
    {
        id: 1,
        text: 'Every committed ack is in the log exactly once, at its sequence number.',
    },
    {
        id: 2,
        text: 'Segments and sequence numbers have no gaps, and the hash chain verifies.',
    },
    {
        id: 3,
        text: "Replaying from scratch shows every committed op's conditions held.",
    },
    { id: 4, text: 'Every conflict names a condition that really was false.' },
    {
        id: 5,
        text: 'Recovery after a crash rebuilds exactly the committed state.',
    },
    { id: 6, text: 'Versions never go backwards.' },
    { id: 7, text: 'No op_id commits twice.' },
    {
        id: 8,
        text: "After an epoch's fence, no older epoch's segment follows.",
    },
    { id: 9, text: 'Every unknown outcome resolves to what the log says.' },
    { id: 10, text: 'Storage behaved as the contract says.' },
]

/** Whether `last` (a run's final step) says it stopped at the step cap. */
export function hitStepCap(last?: Step): boolean {
    return !!last?.events.some(e => e.kind === 'finished' && e.hit_step_cap)
}

/**
 * One sentence on where the run stands. `last` is the run's latest step: at
 * the step cap the engine reports invariant 9 (outcomes left unresolved) as
 * broken, which here reads as what it is, a run that never settled.
 */
export function endSummary(s: Snapshot, last?: Step): string {
    if (hitStepCap(last)) {
        return `Stopped at the step cap after ${s.sim_step.toLocaleString('en-US')} engine steps: the run never settled, so the end check can't vouch for the unresolved ops (invariant 9).`
    }
    const end = s.invariants.end
    if (end.state === 'violated') {
        return `Finished, but invariant ${end.id} is broken: ${end.detail}`
    }
    if (s.invariants.per_step) {
        return `Invariant ${s.invariants.per_step.id} broke at step ${s.sim_step}: ${s.invariants.per_step.detail}`
    }
    if (end.state === 'ok') {
        return `Finished after ${s.n} steps (${duration(s.now_us)} simulated). All ten invariants hold.`
    }
    return `Step ${s.n} of a run in progress, ${duration(s.now_us)} simulated.`
}
