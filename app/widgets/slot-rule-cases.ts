// The slot rule's seven cases, as the picker shows them. Started from the
// "Log engine, slice 1" walkthrough (chapter 9) and checked against the table
// at the top of crates/core/src/owner/resolve.rs and classify_slot /
// on_slot_read / take_read in cambiumdb at commit bad5020 (main, after the
// slice-1 hardening). Where the two disagreed, the code won: "same" is
// decided by the writer token, not a batch nonce, and "ours" also covers the
// fence, which has no batch to ack.

export type SlotCaseKey =
    | 'ours'
    | 'none'
    | 'higher'
    | 'lower'
    | 'lowerafter'
    | 'same'
    | 'fail'

export type SlotCase = {
    key: SlotCaseKey
    /** Completes "GET slot s returned…". */
    label: string
    verdict: string
    tone: 'go' | 'retry' | 'stop' | 'fence'
    explanation: string
}

export const SLOT_CASES: readonly SlotCase[] = [
    {
        key: 'ours',
        label: 'our own write',
        verdict: 'landed',
        tone: 'go',
        explanation:
            'Our write landed and only the response was lost. Treat it as Created: ack the whole batch as committed (or, for the fence, start serving) and move on to slot s + 1.',
    },
    {
        key: 'none',
        label: 'nothing',
        verdict: 'retry same bytes',
        tone: 'retry',
        explanation:
            'Nothing landed. Resend the identical bytes after a backoff (the owner asks to be woken later). The bytes never change once they have been sent.',
    },
    {
        key: 'higher',
        label: "a newer owner's segment",
        verdict: 'close: Fenced',
        tone: 'stop',
        explanation:
            'A newer owner has taken over. Stop. Both the batch in flight and the batch being built are acked NotCommitted, which is safe to resubmit.',
    },
    {
        key: 'lower',
        label: "an older owner's segment",
        verdict: 'absorb, retry at s + 1',
        tone: 'fence',
        explanation:
            'Only while writing our fence: an older owner (a zombie) got there first. Its segment is real history, so replay it and try the fence again at slot s + 1. Once our fence has landed, this becomes the next case.',
    },
    {
        key: 'lowerafter',
        label: 'older owner, after our fence',
        verdict: 'close: Corrupt',
        tone: 'stop',
        explanation:
            "An older owner's segment above our own fence can't happen if storage keeps its contract: the older owner would have met our fence first and been fenced. Treat it as corruption and stop.",
    },
    {
        key: 'same',
        label: 'our epoch, another writer',
        verdict: 'close: Corrupt',
        tone: 'stop',
        explanation:
            'Our epoch but another writer token means two writes from one owner raced for a slot, which the design forbids. Stop as corrupt.',
    },
    {
        key: 'fail',
        label: 'the GET failed too',
        verdict: 'retry the GET',
        tone: 'retry',
        explanation:
            "Still unknown. A transient failure is retried after a backoff (a permanent storage error closes the owner instead). Slot s + 1 is never written until s is settled; ops past their 30 s deadline are acked Unknown meanwhile, and outcome(op_id) reports the truth once it's known.",
    },
]

export function slotCase(key: string | undefined): SlotCase {
    return SLOT_CASES.find(c => c.key === key) ?? SLOT_CASES[0]
}
