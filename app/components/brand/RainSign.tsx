import { useRainPreference } from '~/hooks/useRainPreference'
import { cn } from '~/lib/utils'

/**
 * The 雨 ("rain") sign in the header. It is the rain switch: lit while the
 * rain is on, dark like an unlit tube when it is off. The glyph is drawn as
 * strokes so no Japanese web font is needed.
 */
export function RainSign({ className }: { className?: string }) {
    const [rainOn, setRainOn] = useRainPreference()
    return (
        <button
            type="button"
            data-rain-sign=""
            aria-pressed={rainOn}
            aria-label={rainOn ? 'Turn rain off' : 'Turn rain on'}
            title={rainOn ? 'Turn rain off' : 'Turn rain on'}
            onClick={() => setRainOn(!rainOn)}
            className={cn(['rain-sign', className])}
        >
            <svg
                viewBox="0 0 24 24"
                width="24"
                height="24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
            >
                <path d="M4 4.5h16" />
                <path d="M12 4.5v9" />
                <path d="M5 8.5V20.5" />
                <path d="M5 8.5h14v11a1.2 1.2 0 0 1-1.6 1.1" />
                <path d="M8 11.2l1.3 1.3M8 15.2l1.3 1.3" />
                <path d="M14.7 11.2l1.3 1.3M14.7 15.2l1.3 1.3" />
            </svg>
        </button>
    )
}
