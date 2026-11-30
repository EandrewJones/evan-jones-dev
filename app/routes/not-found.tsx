import type { Route } from './+types/not-found'

// Catch-all for unknown paths. It is prerendered at /404 and copied to
// build/client/404.html (see react-router.config.ts), which static hosts such
// as Cloudflare Pages serve for any unmatched URL. Rendering it as a normal
// route, rather than via the root ErrorBoundary, keeps the prerendered HTML
// identical to what the client renders at any unknown path, so hydration
// succeeds and the theme class survives.
export const meta: Route.MetaFunction = () => [
    { title: 'Page not found | Evan Jones dot dev' },
]

export default function NotFound() {
    return (
        <>
            <h1 className="font-serif">Page not found</h1>
            <p>The page you&apos;re looking for doesn&apos;t exist.</p>
        </>
    )
}
