import { describeEvent } from '~/widgets/sim/describe'
import type { SimEvent, Step } from '~/widgets/sim/types'

/** The last `max` events of `steps`, oldest first, with their step. */
export function lastEvents(
    steps: readonly Step[],
    max: number
): { n: number; event: SimEvent }[] {
    const out: { n: number; event: SimEvent }[] = []
    for (let i = steps.length - 1; i >= 0 && out.length < max; i--) {
        const { n, events } = steps[i]
        for (let j = events.length - 1; j >= 0 && out.length < max; j--) {
            out.push({ n, event: events[j] })
        }
    }
    return out.reverse()
}

/** What happened, newest last, capped so long runs stay light. */
export default function EventFeed({
    steps,
    max = 200,
}: {
    steps: readonly Step[]
    max?: number
}) {
    const events = lastEvents(steps, max)
    return (
        <div
            className="flex h-56 flex-col-reverse overflow-y-auto border bg-background/60 p-2 text-xs"
            tabIndex={0}
            aria-label="Event log"
        >
            {events.length === 0 ? (
                <p className="m-0 text-muted-foreground">
                    Events appear here as the run steps.
                </p>
            ) : (
                <ol className="m-0 list-none p-0">
                    {events.map(({ n, event }, i) => (
                        <li key={`${n}-${i}`} className="flex gap-2">
                            <span className="w-10 shrink-0 text-right text-muted-foreground tabular-nums">
                                {n}
                            </span>
                            <span>{describeEvent(event)}</span>
                        </li>
                    ))}
                </ol>
            )}
        </div>
    )
}
