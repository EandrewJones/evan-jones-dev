import fs from 'node:fs'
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
    ],
} satisfies Config
