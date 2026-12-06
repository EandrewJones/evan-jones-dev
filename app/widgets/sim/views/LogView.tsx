import { useLayoutEffect, useRef } from 'react'
import { cn } from '~/lib/utils'
import { shortKey } from '~/widgets/sim/describe'
import type { Snapshot } from '~/widgets/sim/types'

/**
 * The log, one cell per slot: segment number, the epoch that wrote it and
 * which owner, fences marked. Segment puts still in flight follow as dashed
 * cells. With no snapshot (before Start) it is an empty strip of the same
 * height.
 */
/** Log slots drawn; earlier ones are counted in a leading cell. */
export const LOG_SLOTS_SHOWN = 30

export default function LogView({ snapshot }: { snapshot?: Snapshot }) {
    const log = snapshot?.log ?? []
    const earlier = Math.max(0, log.length - LOG_SLOTS_SHOWN)
    const inflight =
        snapshot?.inflight.filter(r => r.class === 'log' && r.op === 'put') ??
        []
    // Follow the newest slot: while the strip is scrolled to its right edge
    // (the default), keep it there as slots arrive. A reader who scrolls
    // back to older slots stays where they are until they scroll back.
    const strip = useRef<HTMLDivElement>(null)
    const pinned = useRef(true)
    useLayoutEffect(() => {
        const el = strip.current
        if (el && pinned.current) el.scrollLeft = el.scrollWidth
    })
    return (
        <div
            ref={strip}
            className="overflow-x-auto"
            onScroll={e => {
                const el = e.currentTarget
                pinned.current =
                    el.scrollLeft + el.clientWidth >= el.scrollWidth - 8
            }}
        >
            <ol
                aria-label="The log"
                className="m-0 flex h-20 min-w-full list-none items-stretch gap-1.5 p-0 py-1"
            >
                {earlier > 0 && (
                    <li className="flex w-24 shrink-0 items-center border border-dashed border-input p-1.5 text-xs text-muted-foreground">
                        log/1 to log/{earlier}
                    </li>
                )}
                {!log.length && !inflight.length && (
                    <li className="flex items-center text-xs text-muted-foreground">
                        The log is empty.
                    </li>
                )}
                {log.slice(earlier).map(slot => (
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
