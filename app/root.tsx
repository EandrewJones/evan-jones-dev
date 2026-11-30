import {
    isRouteErrorResponse,
    Links,
    Meta,
    Outlet,
    Scripts,
    ScrollRestoration,
} from 'react-router'
import type { Route } from './+types/root'
import SiteLayout from '~/components/layout/Layout'
import { Toaster } from '~/components/ui/sonner'
import { pages, SITE_NAME } from '~/lib/site'
import './app.css'

export const links: Route.LinksFunction = () => [
    // the 雨 sign; favicon.ico and the touch icon are raster fallbacks
    { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' },
    { rel: 'icon', href: '/favicon.ico', sizes: '32x32' },
    { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
    {
        rel: 'alternate',
        type: 'application/rss+xml',
        title: `${SITE_NAME} blog`,
        href: '/rss.xml',
    },
]

// Fallback for the root ErrorBoundary; every route exports its own meta
// (see app/lib/seo.ts).
export const meta: Route.MetaFunction = () => [
    { title: SITE_NAME },
    { name: 'description', content: pages.home.description },
]

export function Layout({ children }: { children: React.ReactNode }) {
    return (
        <html lang="en">
            <head>
                <meta charSet="utf-8" />
                <meta
                    name="viewport"
                    content="width=device-width, initial-scale=1"
                />
                <Meta />
                <Links />
            </head>
            <body className="prose prose-invert max-w-none bg-background text-foreground">
                <SiteLayout>{children}</SiteLayout>
                <ScrollRestoration />
                <Scripts />
                <Toaster />
            </body>
        </html>
    )
}

export default function App() {
    return <Outlet />
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
    let title = 'Something went wrong'
    let details = 'An unexpected error occurred.'

    if (isRouteErrorResponse(error)) {
        title =
            error.status === 404 ? 'Page not found' : `Error ${error.status}`
        details =
            error.status === 404
                ? "The page you're looking for doesn't exist."
                : error.statusText || details
    } else if (import.meta.env.DEV && error instanceof Error) {
        details = error.message
    }

    return (
        <>
            <h1>{title}</h1>
            <p>{details}</p>
        </>
    )
}
