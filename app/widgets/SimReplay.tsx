import { useId, useState } from 'react'
import { WIDGET_MIN_HEIGHTS, type WidgetProps } from '~/widgets/registry'
import { duration, endSummary } from '~/widgets/sim/describe'
import { guided } from '~/widgets/sim/scenarios'
import { usePlayer } from '~/widgets/sim/usePlayer'
import EventFeed from '~/widgets/sim/views/EventFeed'
import LogView from '~/widgets/sim/views/LogView'
import OwnersView from '~/widgets/sim/views/OwnersView'
import Transport from '~/widgets/sim/views/Transport'
import WidgetFrame from '~/widgets/WidgetFrame'

/**
 * A staged run of the real engine with captions:
 * `::widget{name="sim-replay" scenario="zombie-fenced"}`. Next and Back
 * jump caption to caption, or step by step with the toggle. Before Start it
 * shows the scenario's intro and an empty log; the engine loads on Start.
 */
export default function SimReplay({ props }: WidgetProps) {
    const g = guided(props.scenario ?? '')
    const player = usePlayer(g.scenario)
    const [stepwise, setStepwise] = useState(false)
    const toggleId = useId()
    const { status, error, runner, playing, speed } = player.state()
    const snapshot = runner?.snapshot()
    const n = runner?.n ?? 0

    const current = lastWhere(g.captions, c => c.n <= n)
    const caption = current?.text ?? g.intro
    const nextCaption = g.captions.find(c => c.n > n)
    const prevCaption = lastWhere(g.captions, c => c.n < n)
    const atEnd =
        runner?.finished ||
        (!stepwise && !nextCaption && !!runner && n >= g.captions.at(-1)!.n)

    return (
        <WidgetFrame
            name="sim-replay"
            minHeight={WIDGET_MIN_HEIGHTS['sim-replay']}
        >
            <p className="m-0 mb-1 text-xs tracking-[0.04em] text-muted-foreground">
                {g.title}
            </p>
            <div
                aria-live="polite"
                className="mb-3 min-h-[6rem] border-l-2 border-neon pl-3 text-sm sm:min-h-[4.5rem]"
            >
                {current && (
                    <span className="mr-2 text-xs text-neon tabular-nums">
                        step {current.n}
                    </span>
                )}
                {caption}
            </div>

            <Transport
                status={status}
                error={error}
                atStart={n === 0}
                atEnd={!!atEnd}
                playing={playing}
                speed={speed}
                onStart={() => void player.start()}
                onBack={() =>
                    stepwise ? player.back() : player.goTo(prevCaption?.n ?? 0)
                }
                onNext={() =>
                    stepwise || !nextCaption
                        ? player.step()
                        : player.goTo(nextCaption.n)
                }
                onPlay={stepwise ? player.play : undefined}
                onPause={stepwise ? player.pause : undefined}
                onSpeed={stepwise ? player.setSpeed : undefined}
                backLabel="Back"
                nextLabel={stepwise ? 'Step' : 'Next'}
                startLabel="Start the replay"
                position={
                    snapshot
                        ? `step ${n} · ${duration(snapshot.now_us)}`
                        : undefined
                }
            />
            <label
                htmlFor={toggleId}
                className="mt-2 flex w-fit cursor-pointer items-center gap-2 text-xs text-muted-foreground"
            >
                <input
                    id={toggleId}
                    type="checkbox"
                    checked={stepwise}
                    onChange={e => {
                        player.pause()
                        setStepwise(e.target.checked)
                    }}
                    className="accent-[var(--neon)]"
                />
                One engine step at a time
            </label>

            <div className="mt-4 flex flex-col gap-4">
                <LogView snapshot={snapshot} />
                <OwnersView snapshot={snapshot} diagram />
                {runner?.finished && snapshot && (
                    <p className="m-0 text-sm text-neon-2">
                        {endSummary(snapshot, runner.steps.at(-1))}
                    </p>
                )}
                <details>
                    <summary className="cursor-pointer text-sm">
                        Every event so far
                    </summary>
                    <div className="mt-2">
                        <EventFeed steps={runner?.steps ?? []} />
                    </div>
                </details>
            </div>
        </WidgetFrame>
    )
}

function lastWhere<T>(items: readonly T[], ok: (item: T) => boolean) {
    for (let i = items.length - 1; i >= 0; i--) {
        if (ok(items[i])) return items[i]
    }
    return undefined
}
