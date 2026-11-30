import type { Route } from './+types/not-found'
import { pageMeta } from '~/lib/seo'
import { SITE_NAME } from '~/lib/site'

// Catch-all for unknown paths. It is prerendered at /404 and copied to
// build/client/404.html (see react-router.config.ts), which static hosts such
// as Cloudflare Pages serve for any unmatched URL. Rendering it as a normal
// route, rather than via the root ErrorBoundary, keeps the prerendered HTML
// identical to what the client renders at any unknown path, so hydration
// succeeds and the theme class survives.
export const meta: Route.MetaFunction = () =>
    pageMeta({
        title: `Page not found | ${SITE_NAME}`,
        description: "The page you're looking for doesn't exist.",
        noindex: true,
    })

export default function NotFound() {
    return (
        <>
            <h1>Page not found</h1>
            <p>The page you&apos;re looking for doesn&apos;t exist.</p>
        </>
    )
}
