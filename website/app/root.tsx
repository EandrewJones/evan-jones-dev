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
import { Toaster } from '~/components/ui/toaster'
import { themeInitScript } from '~/lib/theme'
import './app.css'

export const links: Route.LinksFunction = () => [
    { rel: 'preconnect', href: 'https://fonts.googleapis.com' },
    {
        rel: 'preconnect',
        href: 'https://fonts.gstatic.com',
        crossOrigin: 'anonymous',
    },
    {
        rel: 'stylesheet',
        href: 'https://fonts.googleapis.com/css2?family=Bungee&family=Fauna+One&display=swap',
    },
]

export const meta: Route.MetaFunction = () => [{ title: 'Evan Jones dot dev' }]

export function Layout({ children }: { children: React.ReactNode }) {
    return (
        // The theme script toggles `.dark` before paint; React never owns
        // that class, so hydration must not try to reconcile it.
        <html lang="en" suppressHydrationWarning>
            <head>
                <meta charSet="utf-8" />
                <meta
                    name="viewport"
                    content="width=device-width, initial-scale=1"
                />
                <Meta />
                <Links />
                <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
            </head>
            <body className="prose max-w-none bg-background text-foreground max-md:prose-sm dark:prose-invert prose-headings:font-serif">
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
            <h1 className="font-serif">{title}</h1>
            <p>{details}</p>
        </>
    )
}
