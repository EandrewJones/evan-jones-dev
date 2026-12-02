import { createReadableStreamFromReadable } from '@react-router/node'
import { PassThrough } from 'node:stream'
import { renderToPipeableStream } from 'react-dom/server'
import type { EntryContext } from 'react-router'
import { ServerRouter } from 'react-router'

export const streamTimeout = 5_000

/**
 * Runs only at build time (`ssr: false` + prerender). React Router's default
 * entry streams the shell first for non-bot requests, which puts each
 * Suspense fallback in the page and the real content in a hidden block at
 * the end, swapped in by an inline script. A static site gains nothing from
 * streaming, so every page waits for all content (`onAllReady`), and
 * `progressiveChunkSize: Infinity` stops React 19.2 from outlining completed
 * boundaries anyway once 12.8 KB of the page is written. Post widgets are
 * then inline in the HTML, readable without JavaScript.
 */
export default function handleRequest(
    request: Request,
    responseStatusCode: number,
    responseHeaders: Headers,
    routerContext: EntryContext
) {
    if (request.method.toUpperCase() === 'HEAD') {
        return new Response(null, {
            status: responseStatusCode,
            headers: responseHeaders,
        })
    }

    return new Promise<Response>((resolve, reject) => {
        let shellRendered = false
        // Abort after `streamTimeout` so rejected boundaries still flush.
        let timeoutId: ReturnType<typeof setTimeout> | undefined = setTimeout(
            () => abort(),
            streamTimeout + 1000
        )

        const { pipe, abort } = renderToPipeableStream(
            <ServerRouter context={routerContext} url={request.url} />,
            {
                progressiveChunkSize: Infinity,
                onAllReady() {
                    shellRendered = true
                    const body = new PassThrough({
                        final(callback) {
                            clearTimeout(timeoutId)
                            timeoutId = undefined
                            callback()
                        },
                    })
                    responseHeaders.set('Content-Type', 'text/html')
                    pipe(body)
                    resolve(
                        new Response(createReadableStreamFromReadable(body), {
                            headers: responseHeaders,
                            status: responseStatusCode,
                        })
                    )
                },
                onShellError(error: unknown) {
                    reject(error)
                },
                onError(error: unknown) {
                    responseStatusCode = 500
                    if (shellRendered) console.error(error)
                },
            }
        )
    })
}
