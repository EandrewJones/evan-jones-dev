import fs from 'node:fs'
import path from 'node:path'
import type { Config } from '@react-router/dev/config'

const postSlugs = fs
    .readdirSync('content/posts')
    .filter(file => file.endsWith('.md'))
    .map(file => file.replace(/\.md$/, ''))

// sitemap.xml (app/lib/crawl-files.server.ts) builds its own page list; fail
// the build if it ever drifts from the HTML pages actually prerendered.
// A Suspense boundary that React streamed out of place (a fallback in the
// page, the content in a hidden block swapped in by script) leaves post
// widgets blank without JavaScript. app/entry.server.tsx prevents it; this
// catches a regression, e.g. after a React upgrade.
function checkNoOutlinedBoundaries(client: string) {
    const outlined = fs
        .readdirSync(client, { recursive: true, encoding: 'utf8' })
        .filter(file => file.endsWith('.html'))
        .filter(file =>
            fs
                .readFileSync(path.join(client, file), 'utf8')
                .includes('<!--$?-->')
        )
    if (outlined.length > 0) {
        throw new Error(
            `Suspense content streamed out of place (see app/entry.server.tsx): ${outlined.join(', ')}`
        )
    }
}

function checkSitemap(client: string) {
    const prerendered = fs
        .readdirSync(client, { recursive: true, encoding: 'utf8' })
        .filter(file => path.basename(file) === 'index.html')
        .map(file => `/${path.dirname(file)}/`.replace(/^\/\.\/$/, '/'))
        .filter(route => route !== '/404/')
        .sort()
    const listed = [
        ...fs
            .readFileSync(path.join(client, 'sitemap.xml'), 'utf8')
            .matchAll(/<loc>([^<]+)<\/loc>/g),
    ]
        .map(match => new URL(match[1]).pathname)
        .sort()
    if (prerendered.join() !== listed.join()) {
        throw new Error(
            `sitemap.xml lists ${listed.join(', ')} ` +
                `but the prerendered pages are ${prerendered.join(', ')}`
        )
    }
}

// Cloudflare Pages serves every page at a trailing slash (/blog/), so a page
// loaded directly keeps that URL in history. When React Router navigates back
// to it, it fetches /blog/_.data, not the /blog.data that prerendering wrote,
// and the 404 replaces the page. Both URLs match the same routes, so each page
// gets a copy of its data at the trailing-slash path too.
function copyDataForTrailingSlash(client: string) {
    for (const file of fs.readdirSync(client, {
        recursive: true,
        encoding: 'utf8',
    })) {
        if (!file.endsWith('.data') || path.basename(file) === '_.data') {
            continue
        }
        const dir = path.join(client, file.replace(/\.data$/, ''))
        if (fs.existsSync(path.join(dir, 'index.html'))) {
            fs.copyFileSync(path.join(client, file), path.join(dir, '_.data'))
        }
    }
}

export default {
    // Fully static: loaders run at build time and every route is emitted as
    // HTML + a .data file under build/client.
    ssr: false,
    prerender: ({ getStaticPaths }) => [
        ...getStaticPaths(),
        ...postSlugs.map(slug => `/blog/${slug}`),
        // The catch-all route; copied to 404.html below.
        '/404',
    ],
    // Static hosts (Cloudflare Pages, Netlify, GitHub Pages) serve a top-level
    // 404.html for unknown paths. It must be the prerendered catch-all route,
    // not __spa-fallback.html: that shell is rendered at `/`, so it would
    // mismatch on hydration and React would discard it (and the theme class).
    buildEnd: ({ reactRouterConfig }) => {
        const client = path.join(reactRouterConfig.buildDirectory, 'client')
        fs.copyFileSync(
            path.join(client, '404', 'index.html'),
            path.join(client, '404.html')
        )
        // Resource routes (sitemap.xml, robots.txt, …) also get a .data file
        // for client navigation, which never happens to them.
        for (const file of [
            'sitemap.xml',
            'robots.txt',
            'llms.txt',
            'rss.xml',
        ]) {
            fs.rmSync(path.join(client, `${file}.data`), { force: true })
        }
        copyDataForTrailingSlash(client)
        checkSitemap(client)
        checkNoOutlinedBoundaries(client)
    },
} satisfies Config
