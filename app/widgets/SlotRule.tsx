import { useId, useState } from 'react'
import { cn } from '~/lib/utils'
import { WIDGET_MIN_HEIGHTS, type WidgetProps } from '~/widgets/registry'
import { SLOT_CASES, type SlotCase, slotCase } from '~/widgets/slot-rule-cases'
import WidgetFrame from '~/widgets/WidgetFrame'

const TONES: Record<SlotCase['tone'], string> = {
    go: 'border-neon-2/60 bg-neon-2/10 text-neon-2',
    retry: 'border-neon/60 bg-neon/10 text-neon',
    fence: 'border-amber-300/60 bg-amber-300/10 text-amber-300',
    stop: 'border-destructive/60 bg-destructive/10 text-destructive',
}

/**
 * The slot rule as a picker: choose what reading slot s returned, see what
 * the owner does. The first render is the `initial` case (default "ours").
 */
export default function SlotRule({ props }: WidgetProps) {
    const [key, setKey] = useState(() => slotCase(props.initial).key)
    const current = slotCase(key)
    const labelId = useId()

    return (
        <WidgetFrame
            name="slot-rule"
            minHeight={WIDGET_MIN_HEIGHTS['slot-rule']}
        >
            <p
                id={labelId}
                className="mb-3 text-xs tracking-[0.04em] text-muted-foreground"
            >
                GET slot s returned…
            </p>
            <div
                role="group"
                aria-labelledby={labelId}
                className="mb-5 flex flex-wrap gap-2"
            >
                {SLOT_CASES.map(c => (
                    <button
                        key={c.key}
                        type="button"
                        aria-pressed={c.key === key}
                        onClick={() => setKey(c.key)}
                        className={cn(
                            'border px-3 py-1.5 text-left text-sm transition-[color,background-color,border-color]',
                            c.key === key
                                ? 'border-neon bg-neon/15 text-neon-core'
                                : 'border-input bg-background/60 text-foreground hover:border-neon/70'
                        )}
                    >
                        {c.label}
                    </button>
                ))}
            </div>
            <div
                aria-live="polite"
                className="flex flex-col items-start gap-3 sm:flex-row"
            >
                <span
                    className={cn(
                        'shrink-0 border px-2.5 py-1 text-xs whitespace-nowrap',
                        TONES[current.tone]
                    )}
                >
                    {current.verdict}
                </span>
                <p className="m-0 text-sm leading-relaxed">
                    {current.explanation}
                </p>
            </div>
        </WidgetFrame>
    )
}
