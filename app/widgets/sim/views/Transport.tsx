import { useEffect, useRef } from 'react'
import { cn } from '~/lib/utils'
import { type Speed, SPEEDS } from '~/widgets/sim/player'

const button =
    'border border-input bg-background/60 px-3 py-1.5 text-sm transition-[color,border-color] hover:border-neon/70 disabled:opacity-40 disabled:hover:border-input'

/**
 * Start, then Back / Step / Play controls. Presentational: the widget says
 * what Back and Next do (one step, or one caption) and labels them.
 */
export default function Transport({
    status,
    error,
    atStart,
    atEnd,
    playing,
    speed,
    onStart,
    onBack,
    onNext,
    onPlay,
    onPause,
    onSpeed,
    backLabel = 'Back',
    nextLabel = 'Step',
    startLabel = 'Start the simulator',
    position,
}: {
    status: 'idle' | 'loading' | 'ready' | 'error'
    error?: string
    atStart: boolean
    atEnd: boolean
    playing: boolean
    speed: Speed
    onStart: () => void
    onBack: () => void
    onNext: () => void
    onPlay?: () => void
    onPause?: () => void
    onSpeed?: (s: Speed) => void
    backLabel?: string
    nextLabel?: string
    startLabel?: string
    /** e.g. "Step 26 · 0.12 s"; shown when ready. */
    position?: string
}) {
    // Start disappears once the engine loads; if it had focus, hand focus to
    // Next/Step so a keyboard user keeps their place.
    const startFocused = useRef(false)
    const nextRef = useRef<HTMLButtonElement>(null)
    useEffect(() => {
        if (status === 'ready' && startFocused.current) {
            startFocused.current = false
            nextRef.current?.focus()
        }
    }, [status])

    if (status !== 'ready') {
        return (
            <div className="flex min-h-10 flex-wrap items-center gap-3">
                <button
                    type="button"
                    className={cn(button, 'border-neon text-neon-core')}
                    disabled={status === 'loading'}
                    onClick={() => {
                        startFocused.current = true
                        onStart()
                    }}
                >
                    {status === 'loading' ? 'Loading…' : startLabel}
                </button>
                <span
                    aria-live="polite"
                    className={cn(
                        'text-xs',
                        status === 'error'
                            ? 'text-destructive'
                            : 'text-muted-foreground'
                    )}
                >
                    {status === 'error'
                        ? error
                        : 'Runs the real engine in your browser (about 270 KB).'}
                </span>
            </div>
        )
    }
    return (
        <div className="flex min-h-10 flex-wrap items-center gap-2">
            <button
                type="button"
                className={button}
                disabled={atStart}
                onClick={onBack}
            >
                ← {backLabel}
            </button>
            <button
                ref={nextRef}
                type="button"
                className={button}
                disabled={atEnd}
                onClick={onNext}
            >
                {nextLabel} →
            </button>
            {onPlay && onPause && (
                <button
                    type="button"
                    className={button}
                    disabled={atEnd && !playing}
                    aria-pressed={playing}
                    onClick={playing ? onPause : onPlay}
                >
                    {playing ? 'Pause' : 'Play'}
                </button>
            )}
            {onSpeed && (
                <div
                    role="group"
                    aria-label="Speed"
                    className="flex items-center gap-1 text-xs"
                >
                    {SPEEDS.map(s => (
                        <button
                            key={s}
                            type="button"
                            aria-pressed={s === speed}
                            onClick={() => onSpeed(s)}
                            className={cn(
                                'border px-2 py-1',
                                s === speed
                                    ? 'border-neon text-neon-core'
                                    : 'border-input'
                            )}
                        >
                            {s}×
                        </button>
                    ))}
                </div>
            )}
            {position && (
                <span className="ml-auto text-xs text-muted-foreground tabular-nums">
                    {position}
                </span>
            )}
        </div>
    )
}
