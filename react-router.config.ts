import fs from 'node:fs'
import path from 'node:path'
import type { Config } from '@react-router/dev/config'

const postSlugs = fs
    .readdirSync('content/posts')
    .filter(file => file.endsWith('.md'))
    .map(file => file.replace(/\.md$/, ''))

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
    },
} satisfies Config
