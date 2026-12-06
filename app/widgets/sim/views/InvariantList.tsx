import { cn } from '~/lib/utils'
import { INVARIANTS } from '~/widgets/sim/describe'
import type { Snapshot } from '~/widgets/sim/types'

type Mark = 'holds' | 'broken' | 'pending' | 'unsettled'

function mark(id: number, s: Snapshot | undefined, capped: boolean): Mark {
    if (!s) return 'pending'
    // At the step cap the end check reports 9; the run just never settled.
    if (capped) return id === 9 ? 'unsettled' : 'pending'
    if (s.invariants.per_step?.id === id) return 'broken'
    const end = s.invariants.end
    if (end.state === 'violated') return end.id === id ? 'broken' : 'pending'
    if (end.state === 'ok') return 'holds'
    return 'pending'
}

const MARKS: Record<Mark, { label: string; className: string }> = {
    holds: { label: 'holds', className: 'text-neon-2' },
    broken: { label: 'broken', className: 'text-destructive' },
    pending: {
        label: 'checked at the end',
        className: 'text-muted-foreground',
    },
    unsettled: { label: 'not settled', className: 'text-amber-300' },
}

/** The ten invariants and whether each held. */
export default function InvariantList({
    snapshot,
    capped = false,
}: {
    snapshot?: Snapshot
    capped?: boolean
}) {
    return (
        <ol className="m-0 grid list-none gap-1 p-0 text-xs">
            {INVARIANTS.map(inv => {
                const m = MARKS[mark(inv.id, snapshot, capped)]
                return (
                    <li
                        key={inv.id}
                        className="grid grid-cols-[1.5rem_minmax(0,1fr)_auto] gap-2"
                    >
                        <span className="text-neon tabular-nums">{inv.id}</span>
                        <span>{inv.text}</span>
                        <span className={cn('whitespace-nowrap', m.className)}>
                            {m.label}
                        </span>
                    </li>
                )
            })}
        </ol>
    )
}
