import { type RouteConfig, index, route } from '@react-router/dev/routes'

export default [
    index('routes/home.tsx'),
    route('about', 'routes/about.tsx'),
    route('blog', 'routes/blog.tsx'),
    route('blog/:slug', 'routes/post.tsx'),
    route('open-source', 'routes/open-source.tsx'),
    route('research', 'routes/research.tsx'),
    // Build-time files for crawlers (see app/lib/crawl-files.server.ts)
    route('sitemap.xml', 'routes/sitemap.ts'),
    route('robots.txt', 'routes/robots.ts'),
    route('llms.txt', 'routes/llms.ts'),
    route('rss.xml', 'routes/rss.ts'),
    route('*', 'routes/not-found.tsx'),
] satisfies RouteConfig
