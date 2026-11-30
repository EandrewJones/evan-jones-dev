import { type RouteConfig, index, route } from '@react-router/dev/routes'

export default [
    index('routes/home.tsx'),
    route('about', 'routes/about.tsx'),
    route('blog', 'routes/blog.tsx'),
    route('blog/:slug', 'routes/post.tsx'),
    route('open-source', 'routes/open-source.tsx'),
    route('research', 'routes/research.tsx'),
    route('*', 'routes/not-found.tsx'),
] satisfies RouteConfig
