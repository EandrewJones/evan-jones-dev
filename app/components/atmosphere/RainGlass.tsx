import { useEffect, useRef } from 'react'
import { createRainGlass } from '~/lib/rain-glass'

type Props = {
    /** 0..1, how hard it rains */
    rain?: number
    /** 0..1, how thick the condensation haze is */
    condensation?: number
}

/**
 * Rain on the window. Renders an empty box on the server; the canvases and
 * the simulation start after hydration, so the prerendered HTML never changes.
 */
export function RainGlass({ rain = 0.3, condensation = 0.5 }: Props) {
    const ref = useRef<HTMLDivElement>(null)
    useEffect(() => {
        const box = ref.current
        if (!box) return
        const reducedMotion = window.matchMedia(
            '(prefers-reduced-motion: reduce)'
        ).matches
        const glass = createRainGlass(box, {
            rain,
            condensation,
            reducedMotion,
        })
        // Track the reading column so the mask fades drops over it.
        const main = document.querySelector('main')
        const track = () => {
            if (!main) return
            const rect = main.getBoundingClientRect()
            box.style.setProperty('--text-l', `${rect.left}px`)
            box.style.setProperty('--text-r', `${rect.right}px`)
        }
        track()
        const observer = new ResizeObserver(track)
        if (main) observer.observe(main)
        window.addEventListener('resize', track)
        return () => {
            glass.destroy()
            observer.disconnect()
            window.removeEventListener('resize', track)
        }
    }, [rain, condensation])
    return (
        <div
            ref={ref}
            className="atmo-rain"
            data-atmosphere="rain"
            aria-hidden="true"
        />
    )
}
