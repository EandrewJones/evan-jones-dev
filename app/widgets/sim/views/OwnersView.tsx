import { duration } from '~/widgets/sim/describe'
import type { OwnerView, Snapshot } from '~/widgets/sim/types'
import StateMachineDiagram from '~/widgets/state-machine/StateMachineDiagram'
import { nodesForPhase, type StateId } from '~/widgets/state-machine/model'

const PHASE_LABELS: Record<string, string> = {
    claim_epoch: 'claiming an epoch',
    load_checkpoint: 'loading a checkpoint',
    probe_tail: 'reading the log tail',
    write_fence: 'writing its fence',
    serving: 'serving',
    closed: 'closed',
}

function status(o: OwnerView): string {
    switch (o.status.state) {
        case 'live':
            return PHASE_LABELS[o.phase] ?? o.phase
        case 'paused':
            return `paused until ${duration(o.status.until_us)} (was ${PHASE_LABELS[o.phase] ?? o.phase})`
        case 'crashed':
            return 'crashed'
        case 'closed':
            return `closed: ${o.status.reason}`
    }
}

/** Crashed or closed owners kept in the table; older ones are counted. */
const RECENT_GONE = 2

/**
 * The rows to show: every live or paused owner, and the last few crashed or
 * closed ones (a high crash rate makes thousands). `hidden` counts the rest.
 */
export function visibleOwners(owners: readonly OwnerView[]): {
    rows: OwnerView[]
    hidden: number
} {
    const gone = owners.filter(
        o => o.status.state === 'crashed' || o.status.state === 'closed'
    )
    const keep = new Set([
        ...owners.filter(o => !gone.includes(o)),
        ...gone.slice(-RECENT_GONE),
    ])
    return {
        rows: owners.filter(o => keep.has(o)),
        hidden: owners.length - keep.size,
    }
}

/**
 * Each owner's epoch and state, and optionally the state machine with the
 * live owners' phases lit.
 */
export default function OwnersView({
    snapshot,
    diagram = false,
}: {
    snapshot?: Snapshot
    diagram?: boolean
}) {
    const owners = snapshot?.owners ?? []
    const { rows, hidden } = visibleOwners(owners)
    const lit: StateId[] = owners
        .filter(o => o.status.state === 'live' || o.status.state === 'closed')
        .flatMap(o => nodesForPhase(o.phase))
    return (
        <div className="flex flex-col gap-3">
            <table className="w-full text-left text-xs">
                <thead className="text-muted-foreground">
                    <tr>
                        <th className="py-1 pr-3 font-normal">Owner</th>
                        <th className="py-1 pr-3 font-normal">Epoch</th>
                        <th className="py-1 font-normal">State</th>
                    </tr>
                </thead>
                <tbody>
                    {owners.length === 0 && (
                        <tr>
                            <td
                                colSpan={3}
                                className="py-1 text-muted-foreground"
                            >
                                No owners yet.
                            </td>
                        </tr>
                    )}
                    {hidden > 0 && (
                        <tr className="border-t">
                            <td
                                colSpan={3}
                                className="py-1 text-muted-foreground"
                            >
                                {hidden} earlier owner{hidden === 1 ? '' : 's'}{' '}
                                crashed or closed
                            </td>
                        </tr>
                    )}
                    {rows.map(o => (
                        <tr key={o.owner} className="border-t">
                            <td className="py-1 pr-3">
                                {o.owner}
                                {o.is_final && ' (final)'}
                            </td>
                            <td className="py-1 pr-3 tabular-nums">
                                {o.epoch}
                            </td>
                            <td className="py-1">{status(o)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
            {diagram && (
                <div className="overflow-x-auto">
                    <StateMachineDiagram
                        lit={lit}
                        compact
                        className="min-w-[520px]"
                    />
                </div>
            )}
        </div>
    )
}
