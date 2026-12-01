import { useEffect, useRef } from 'react'
import { Link } from 'react-router'

/**
 * "evanjones.dev" as a neon sign. It flickers on at load, and again whenever
 * the window or tab comes back into focus (see `power-on` in app.css).
 */
export function Logo() {
    const ref = useRef<HTMLAnchorElement>(null)

    useEffect(() => {
        let last = 0
        const replay = () => {
            const el = ref.current
            if (!el || document.visibilityState !== 'visible') return
            // Switching tabs fires both visibilitychange and focus.
            const now = performance.now()
            if (now - last < 500) return
            last = now
            // Under reduced motion the CSS sets `animation: none`, so this
            // finds nothing to replay.
            for (const animation of el.getAnimations({ subtree: true })) {
                animation.cancel()
                animation.play()
            }
        }
        document.addEventListener('visibilitychange', replay)
        window.addEventListener('focus', replay)
        return () => {
            document.removeEventListener('visibilitychange', replay)
            window.removeEventListener('focus', replay)
        }
    }, [])

    return (
        <Link
            ref={ref}
            to="/"
            className="logo"
            aria-label="evanjones.dev, home"
        >
            <span className="logo-name">evanjones</span>
            <span className="logo-tld">.dev</span>
        </Link>
    )
}
