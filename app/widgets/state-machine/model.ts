// The owner's state machine. Layout ported from the slice-1 walkthrough
// artifact; names, triggers and actions checked against cambiumdb at tag
// wasm-v0.1.0 (commit 9327947): the transition table in
// crates/core/src/coverage.rs, the phases in crates/core/src/owner/state.rs
// and the defaults in OwnerConfig (crates/core/src/types.rs).
import type { PhaseName } from '~/widgets/sim/types'

export type StateId =
    | 'S1'
    | 'S2'
    | 'S3'
    | 'S4'
    | 'S5'
    | 'S6'
    | 'S7'
    | 'S8'
    | 'S9'
    | 'S10'
    | 'S11'

export type TransitionId = `T${number}`

export type StateGroup = 'recovery' | 'serving' | 'resolution' | 'terminal'

export type State = {
    id: StateId
    name: string
    group: StateGroup
    /** Centre, in the diagram's 1210 × 640 viewBox. */
    x: number
    y: number
    text: string
    /** The storage requests it sends. */
    sends: string
}

export type EdgeShape =
    | { kind: 'line' }
    /** A quadratic curve bowed `c` units off the straight line; label at `t`. */
    | { kind: 'curve'; c: number; t?: number }
    | { kind: 'loop'; side: 'top' | 'bottom' }
    /** A polyline (to the Closed band) with its label at `label`. */
    | { kind: 'path'; points: [number, number][]; label: [number, number] }
    /** From any state to the Closed band: a label only. */
    | { kind: 'band'; label: [number, number] }

export type Transition = {
    id: TransitionId
    from: StateId | '*'
    to: StateId
    trigger: string
    action: string
    shape: EdgeShape
}

export const STATES: State[] = [
    {
        id: 'S1',
        name: 'ClaimEpoch',
        group: 'recovery',
        x: 115,
        y: 110,
        text: 'Recovery starts here. The owner lists epoch/ and claims the next epoch number with a create-only put. A later owner fences this one out by claiming a higher number.',
        sends: 'List epoch/\nPutIfAbsent epoch/<max+1>',
    },
    {
        id: 'S2',
        name: 'LoadCheckpoint',
        group: 'recovery',
        x: 365,
        y: 110,
        text: 'Lists ckpt/ and loads the newest checkpoint, checking its CRC. If a checkpoint is missing or damaged it falls back to the next older one, and finally to an empty index. A checkpoint holds the index, the op_ids seen and the hash-chain state.',
        sends: 'List ckpt/\nGet ckpt/<n>',
    },
    {
        id: 'S3',
        name: 'ProbeTail',
        group: 'recovery',
        x: 615,
        y: 110,
        text: 'Reads the log after the checkpoint: up to 32 Gets of log/<n+1>, <n+2>, … in flight at once, replayed strictly in slot order. Each segment is checked (CRC and hash link) before it is applied. The first missing slot is the end of the log, so no ordered listing is needed.',
        sends: 'Get log/<k>, several at once',
    },
    {
        id: 'S4',
        name: 'WriteFence',
        group: 'recovery',
        x: 865,
        y: 110,
        text: "Writes an empty segment carrying the owner's epoch at the next slot. An older owner that writes after this loses the slot and learns it has been replaced. No ops are accepted until the fence is in the log.",
        sends: 'PutIfAbsent log/<k>  (empty, our epoch)',
    },
    {
        id: 'S5',
        name: 'Idle',
        group: 'serving',
        x: 115,
        y: 340,
        text: 'Serving, with nothing buffered, nothing in flight and no timers. An idle namespace costs nothing.',
        sends: '(nothing)',
    },
    {
        id: 'S6',
        name: 'Batching',
        group: 'serving',
        x: 365,
        y: 340,
        text: 'Building the next batch. Each op is checked as it arrives, against committed state, the batch in flight and earlier ops in this batch, so accept or reject is decided at once. The ack waits until the batch is durable. The batch closes 10 ms after its first op, or at 8 MiB or 10,000 ops.',
        sends: 'WakeAt(first op + 10 ms)',
    },
    {
        id: 'S7',
        name: 'WritingBlobs',
        group: 'serving',
        x: 615,
        y: 340,
        text: 'The batch is frozen. Content over 16 KiB is written to blob/<sha256> first, so a segment only ever points at content that already exists.',
        sends: 'PutIfAbsent blob/<sha256>  (one per large update)',
    },
    {
        id: 'S8',
        name: 'SegmentInFlight',
        group: 'serving',
        x: 865,
        y: 340,
        text: 'Exactly one segment put is outstanding, at slot s. New ops keep arriving and go into the next batch, but nothing is written to s+1 until s is settled.',
        sends: 'PutIfAbsent log/<s>',
    },
    {
        id: 'S9',
        name: 'ResolvingSlot',
        group: 'resolution',
        x: 1085,
        y: 225,
        text: 'The put at slot s came back as something other than Created: AlreadyExists, Ambiguous or Transient. The owner reads the slot back and decides from its header what really happened. This is the slot rule.',
        sends: 'Get log/<s>',
    },
    {
        id: 'S10',
        name: 'AbsorbZombie',
        group: 'resolution',
        x: 1085,
        y: 110,
        text: "Recovery only. While the owner was writing its fence, an older owner wrote that slot first. Its segment is real history, so the owner replays it and retries the fence one slot later. Once serving, an older epoch can't appear (it would sit after our fence), so that case closes as Corrupt instead.",
        sends: 'nothing new, then PutIfAbsent log/<k+1> (the fence)',
    },
    {
        id: 'S11',
        name: 'Closed',
        group: 'terminal',
        x: 605,
        y: 597,
        text: 'Terminal: Fenced, Corrupt or StoragePermanent. The namespace returns Closed from then on and is never reopened automatically.',
        sends: 'Closed { reason }',
    },
]

export const TRANSITIONS: Transition[] = [
    {
        id: 'T1',
        from: 'S1',
        to: 'S1',
        trigger: 'The epoch put comes back AlreadyExists.',
        action: 'Someone else claimed that number. List epoch/ again and claim the next one.',
        shape: { kind: 'loop', side: 'top' },
    },
    {
        id: 'T2',
        from: 'S1',
        to: 'S2',
        trigger:
            'The epoch put comes back Created, or Ambiguous and a Get shows our instance id.',
        action: 'List ckpt/.',
        shape: { kind: 'line' },
    },
    {
        id: 'T3',
        from: 'S2',
        to: 'S3',
        trigger: 'A checkpoint loaded and verified, or none was listed.',
        action: 'Build the index, op_id set and chain state; start the Gets of the log tail.',
        shape: { kind: 'line' },
    },
    {
        id: 'T4',
        from: 'S3',
        to: 'S3',
        trigger:
            'The next tail segment arrives: epoch no higher than ours, CRC and hash link good.',
        action: 'Replay it into the index and keep probing.',
        shape: { kind: 'loop', side: 'top' },
    },
    {
        id: 'T5',
        from: 'S3',
        to: 'S4',
        trigger: 'The Get of the next slot finds nothing: the end of the log.',
        action: 'Encode an empty fence segment with our epoch; PutIfAbsent it at that slot.',
        shape: { kind: 'line' },
    },
    {
        id: 'T6',
        from: 'S3',
        to: 'S11',
        trigger:
            'A replayed segment has a higher epoch than ours, or a CRC or hash link fails.',
        action: 'Close as Fenced, or as Corrupt.',
        shape: {
            kind: 'path',
            points: [
                [700, 110],
                [712, 110],
                [712, 575],
            ],
            label: [712, 548],
        },
    },
    {
        id: 'T7',
        from: 'S4',
        to: 'S5',
        trigger:
            'The fence put comes back Created, or the slot rule finds our fence there.',
        action: 'Start accepting ops.',
        shape: { kind: 'curve', c: -30 },
    },
    {
        id: 'T8',
        from: 'S4',
        to: 'S9',
        trigger:
            'The fence put comes back AlreadyExists, Ambiguous or Transient.',
        action: 'Get the slot and apply the slot rule.',
        shape: { kind: 'line' },
    },
    {
        id: 'T9',
        from: 'S5',
        to: 'S6',
        trigger: 'The first op is submitted.',
        action: 'Check for a repeated op_id, then check its requirements and record accept or reject. Wake in 10 ms.',
        shape: { kind: 'line' },
    },
    {
        id: 'T10',
        from: 'S6',
        to: 'S6',
        trigger: 'Another op is submitted.',
        action: 'Check it against committed state, the batch in flight and this batch; record accept or reject.',
        shape: { kind: 'loop', side: 'top' },
    },
    {
        id: 'T11',
        from: 'S6',
        to: 'S7',
        trigger: 'The batch closes with content over the 16 KiB inline limit.',
        action: 'Freeze the batch; PutIfAbsent blob/<sha256> for each large update.',
        shape: { kind: 'line' },
    },
    {
        id: 'T12',
        from: 'S6',
        to: 'S8',
        trigger: 'The batch closes with no large content.',
        action: 'Freeze and encode segment s; PutIfAbsent log/<s>.',
        shape: { kind: 'curve', c: 260, t: 0.5 },
    },
    {
        id: 'T13',
        from: 'S7',
        to: 'S7',
        trigger: 'A blob put comes back Transient or Ambiguous.',
        action: 'Put the same blob again. It is addressed by its hash, so that is always safe, and AlreadyExists counts as stored.',
        shape: { kind: 'loop', side: 'bottom' },
    },
    {
        id: 'T14',
        from: 'S7',
        to: 'S8',
        trigger: 'Every blob is stored.',
        action: 'Encode segment s; PutIfAbsent log/<s>.',
        shape: { kind: 'line' },
    },
    {
        id: 'T15',
        from: 'S8',
        to: 'S6',
        trigger: 'The segment put comes back Created, and ops are waiting.',
        action: 'Ack the batch, Committed or Conflict for each op. The next batch carries on.',
        shape: { kind: 'curve', c: 200 },
    },
    {
        id: 'T16',
        from: 'S8',
        to: 'S8',
        trigger: 'An op is submitted while segment s is in flight.',
        action: 'Check it and add it to the next batch. It waits: s+1 is not written until s is settled.',
        shape: { kind: 'loop', side: 'top' },
    },
    {
        id: 'T17',
        from: 'S8',
        to: 'S9',
        trigger:
            'The segment put comes back AlreadyExists, Ambiguous or Transient.',
        action: 'Get log/<s> and compare its header with ours.',
        shape: { kind: 'line' },
    },
    {
        id: 'T18',
        from: 'S9',
        to: 'S8',
        trigger: 'The slot Get finds nothing: our put did not land.',
        action: 'After a backoff, put the identical frozen bytes again.',
        shape: { kind: 'curve', c: 40 },
    },
    {
        id: 'T19',
        from: 'S9',
        to: 'S9',
        trigger: 'The slot Get itself fails.',
        action: 'Retry the Get after a backoff. Ops past their 30 s deadline are acked Unknown meanwhile.',
        shape: { kind: 'loop', side: 'top' },
    },
    {
        id: 'T20',
        from: 'S9',
        to: 'S6',
        trigger:
            'The slot Get finds our own writer token: the put landed and only the response was lost.',
        action: 'Ack the batch as committed, exactly as if the put had come back Created (to Idle if nothing is waiting).',
        shape: { kind: 'curve', c: 70, t: 0.28 },
    },
    {
        id: 'T21',
        from: 'S9',
        to: 'S10',
        trigger:
            'The slot Get finds an older epoch while we are writing our fence.',
        action: "Decode the older owner's segment.",
        shape: { kind: 'line' },
    },
    {
        id: 'T22',
        from: 'S10',
        to: 'S4',
        trigger: "The older owner's segment is replayed.",
        action: 'Retry the fence one slot later.',
        shape: { kind: 'line' },
    },
    {
        id: 'T23',
        from: 'S9',
        to: 'S11',
        trigger:
            'The slot Get finds a newer epoch; or our epoch with another batch nonce; or an older epoch while serving.',
        action: 'A newer epoch closes as Fenced: ops in flight and in the next batch get NotCommitted. The other two close as Corrupt.',
        shape: {
            kind: 'path',
            points: [
                [1170, 225],
                [1182, 225],
                [1182, 575],
            ],
            label: [1182, 360],
        },
    },
    {
        id: 'T24',
        from: '*',
        to: 'S11',
        trigger:
            'From any state: a Permanent storage error, or any other close that is neither T6 nor T23.',
        action: 'Close as StoragePermanent (or Corrupt or Fenced, for the rarer cases).',
        shape: { kind: 'band', label: [130, 597] },
    },
    {
        id: 'T25',
        from: 'S8',
        to: 'S5',
        trigger: 'The segment put comes back Created, and nothing is waiting.',
        action: 'Ack the batch; no timers left.',
        shape: { kind: 'curve', c: -360, t: 0.5 },
    },
    {
        id: 'T26',
        from: 'S2',
        to: 'S2',
        trigger:
            'A listed checkpoint is bad: missing, failing its CRC, or not decodable.',
        action: 'Skip it and try the next older one, or start from an empty index; then probe the tail as in T3.',
        shape: { kind: 'loop', side: 'top' },
    },
]

export type Walkthrough = {
    name: string
    steps: { t: TransitionId; text: string }[]
}

export const WALKTHROUGHS: Walkthrough[] = [
    {
        name: 'Clean start',
        steps: [
            { t: 'T2', text: 'Claimed epoch 7 on the first try.' },
            { t: 'T3', text: 'Loaded the checkpoint at segment 1,000.' },
            {
                t: 'T5',
                text: "log/1,001 doesn't exist: that's the end of the log.",
            },
            { t: 'T7', text: 'Fence written at 1,001. Serving.' },
            { t: 'T9', text: 'The first op arrives; the 10 ms window starts.' },
            { t: 'T10', text: 'Two more ops arrive and are checked.' },
            {
                t: 'T12',
                text: 'The window ends: segment 1,002 is frozen and written.',
            },
            { t: 'T25', text: 'Created. All three ops are acked.' },
        ],
    },
    {
        name: 'Lost response',
        steps: [
            { t: 'T9', text: 'An op arrives.' },
            { t: 'T12', text: 'Segment s is written…' },
            { t: 'T17', text: '…but the response is lost: Ambiguous.' },
            {
                t: 'T20',
                text: 'Get log/<s> shows our own writer token. It landed; ack as committed.',
            },
        ],
    },
    {
        name: 'Nothing landed',
        steps: [
            { t: 'T9', text: 'An op arrives.' },
            { t: 'T12', text: 'Segment s is written…' },
            { t: 'T17', text: '…and comes back Transient.' },
            {
                t: 'T18',
                text: 'Get log/<s> finds nothing. Put the identical bytes again after a backoff.',
            },
            { t: 'T25', text: 'Created. Acked.' },
        ],
    },
    {
        name: 'Older owner got there first',
        steps: [
            { t: 'T5', text: 'log/k is empty: write our fence there…' },
            {
                t: 'T8',
                text: '…AlreadyExists: the old owner just wrote slot k.',
            },
            { t: 'T21', text: 'Slot k holds a segment from an older epoch.' },
            {
                t: 'T22',
                text: 'Replay it into the index, then retry the fence at k+1.',
            },
            {
                t: 'T7',
                text: "Fence written. Serving, with the old owner's ops included.",
            },
        ],
    },
    {
        name: "We've been replaced",
        steps: [
            { t: 'T9', text: 'An op arrives.' },
            { t: 'T12', text: 'Segment s is written…' },
            { t: 'T17', text: '…AlreadyExists.' },
            {
                t: 'T23',
                text: 'Slot s holds a newer epoch. Close as Fenced; pending ops get NotCommitted.',
            },
        ],
    },
    {
        name: 'Restart after a crash',
        steps: [
            {
                t: 'T1',
                text: 'Epoch 8 was already taken: the old process got further than we thought.',
            },
            { t: 'T2', text: 'Claimed epoch 9.' },
            { t: 'T3', text: 'Loaded the latest checkpoint.' },
            { t: 'T4', text: 'Replayed log/1,201.' },
            { t: 'T4', text: 'Replayed log/1,202.' },
            { t: 'T5', text: 'log/1,203 is empty: the end of the log.' },
            { t: 'T7', text: 'Fence written. Serving.' },
        ],
    },
    {
        name: 'Damaged checkpoint',
        steps: [
            { t: 'T2', text: 'Claimed epoch 4.' },
            {
                t: 'T26',
                text: 'ckpt/40 fails its CRC. Skip it and try the next older one.',
            },
            { t: 'T3', text: 'ckpt/20 loads and verifies.' },
            {
                t: 'T4',
                text: 'Replayed log/21 onward, the segments the damaged checkpoint would have covered.',
            },
            { t: 'T5', text: 'The next slot is empty: the end of the log.' },
            { t: 'T7', text: 'Fence written. Serving.' },
        ],
    },
    {
        name: 'Large content',
        steps: [
            { t: 'T9', text: 'An op with a 2 MiB update arrives.' },
            { t: 'T11', text: 'The window ends: the blob goes first.' },
            {
                t: 'T13',
                text: 'The blob put was Ambiguous; put it again (AlreadyExists counts as stored).',
            },
            {
                t: 'T14',
                text: 'Blob stored; the segment is written, pointing at it.',
            },
            { t: 'T25', text: 'Created. Acked.' },
        ],
    },
]

const PHASE_NODES: Record<PhaseName, StateId[]> = {
    claim_epoch: ['S1'],
    load_checkpoint: ['S2'],
    probe_tail: ['S3'],
    write_fence: ['S4'],
    // The engine reports serving as one phase; its sub-states are internal.
    serving: ['S5', 'S6', 'S7', 'S8', 'S9'],
    closed: ['S11'],
}

/** The diagram states to light for an engine phase. */
export function nodesForPhase(phase: PhaseName): StateId[] {
    return PHASE_NODES[phase]
}
