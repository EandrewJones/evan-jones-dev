import { cn } from '~/lib/utils'
import { shortKey } from '~/widgets/sim/describe'
import type { Snapshot } from '~/widgets/sim/types'

/**
 * The log, one cell per slot: segment number, the epoch that wrote it and
 * which owner, fences marked. Segment puts still in flight follow as dashed
 * cells. With no snapshot (before Start) it is an empty strip of the same
 * height.
 */
export default function LogView({ snapshot }: { snapshot?: Snapshot }) {
    const inflight =
        snapshot?.inflight.filter(r => r.class === 'log' && r.op === 'put') ??
        []
    return (
        <div className="overflow-x-auto">
            <ol
                aria-label="The log"
                className="m-0 flex h-20 min-w-full list-none items-stretch gap-1.5 p-0 py-1"
            >
                {!snapshot?.log.length && !inflight.length && (
                    <li className="flex items-center text-xs text-muted-foreground">
                        The log is empty.
                    </li>
                )}
                {snapshot?.log.map(slot => (
                    <li
                        key={slot.segment}
                        className={cn(
                            'flex w-24 shrink-0 flex-col justify-between border p-1.5 text-xs leading-tight',
                            slot.fence
                                ? 'border-amber-300/70 bg-amber-300/10'
                                : 'border-neon-2/60 bg-neon-2/10'
                        )}
                    >
                        <span className="font-medium">log/{slot.segment}</span>
                        <span className="text-muted-foreground">
                            {slot.fence
                                ? 'fence'
                                : `${slot.entries} op${slot.entries === 1 ? '' : 's'}`}
                        </span>
                        <span>
                            epoch {slot.epoch}
                            {slot.writer_owner !== null &&
                                `, o${slot.writer_owner}`}
                        </span>
                    </li>
                ))}
                {inflight.map(r => (
                    <li
                        key={`${r.owner}-${r.req}`}
                        className={cn(
                            'flex w-24 shrink-0 flex-col justify-between border border-dashed border-input p-1.5 text-xs leading-tight text-muted-foreground',
                            r.stale && 'opacity-50'
                        )}
                    >
                        <span>{shortKey(r.key)}</span>
                        <span>in flight</span>
                        <span>from o{r.owner}</span>
                    </li>
                ))}
            </ol>
        </div>
    )
}
