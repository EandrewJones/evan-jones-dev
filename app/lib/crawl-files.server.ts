// Bodies of the crawler-facing files: sitemap.xml, robots.txt, llms.txt and
// rss.xml. Each is a prerendered resource route (app/routes/*.ts), so these run
// only at build time and new posts appear automatically. The page list is
// `pages` plus one entry per post: the same set react-router.config.ts
// prerenders, which `buildEnd` there checks against the emitted HTML.

import {
    getOpenSourceProjects,
    getPosts,
    getResearchProjects,
} from '~/lib/content.server'
import {
    absoluteUrl,
    AUTHOR,
    canonicalUrl,
    pages,
    SITE_HOST,
    SITE_NAME,
    SITE_URL,
} from '~/lib/site'

function xmlEscape(text: string) {
    return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;')
}

/** `2024-06-10…` or `2021-08-21` → `2024-06-10`. */
function day(date: string) {
    return date.slice(0, 10)
}

export function sitemapXml() {
    const posts = getPosts()
    const newestPost = posts[0]?.publishedAt
    const entries: { path: string; lastmod?: string }[] = [
        ...Object.values(pages).map(page => ({
            path: page.path,
            lastmod: page === pages.blog ? newestPost : undefined,
        })),
        ...posts.map(post => ({
            path: `/blog/${post.slug}`,
            lastmod: post.publishedAt,
        })),
    ]
    const urls = entries.map(({ path, lastmod }) =>
        [
            '  <url>',
            `    <loc>${xmlEscape(canonicalUrl(path))}</loc>`,
            lastmod ? `    <lastmod>${day(lastmod)}</lastmod>` : null,
            '  </url>',
        ]
            .filter(Boolean)
            .join('\n')
    )
    return [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
        ...urls,
        '</urlset>',
        '',
    ].join('\n')
}

export function robotsTxt() {
    return [
        `# ${SITE_URL}/robots.txt (generated at build time)`,
        '#',
        '# Everything is open to every crawler, including AI search and',
        '# assistant crawlers (GPTBot, OAI-SearchBot, ChatGPT-User, ClaudeBot,',
        '# Claude-SearchBot, PerplexityBot, Google-Extended, Applebot, …):',
        '# being found and cited is the point of this site. To opt one out, add',
        '# a group such as "User-agent: GPTBot" + "Disallow: /".',
        'User-agent: *',
        'Allow: /',
        // The SPA shell rendered at "/": a duplicate of the home page.
        'Disallow: /__spa-fallback.html',
        '',
        `Sitemap: ${SITE_URL}/sitemap.xml`,
        '',
    ].join('\n')
}

function rfc822(date: string) {
    const iso = /^\d{4}-\d{2}-\d{2}$/.test(date) ? `${date}T00:00:00Z` : date
    return new Date(iso).toUTCString()
}

export function rssXml() {
    const posts = getPosts()
    const items = posts.map(post => {
        const url = canonicalUrl(`/blog/${post.slug}`)
        return [
            '    <item>',
            `      <title>${xmlEscape(post.title)}</title>`,
            `      <link>${url}</link>`,
            `      <guid isPermaLink="true">${url}</guid>`,
            `      <pubDate>${rfc822(post.publishedAt)}</pubDate>`,
            `      <dc:creator>${xmlEscape(AUTHOR.name)}</dc:creator>`,
            post.description
                ? `      <description>${xmlEscape(post.description)}</description>`
                : null,
            ...post.categories.map(
                category => `      <category>${xmlEscape(category)}</category>`
            ),
            '    </item>',
        ]
            .filter(Boolean)
            .join('\n')
    })
    return [
        '<?xml version="1.0" encoding="UTF-8"?>',
        '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">',
        '  <channel>',
        `    <title>${xmlEscape(SITE_NAME)}</title>`,
        `    <link>${canonicalUrl(pages.blog.path)}</link>`,
        `    <description>${xmlEscape(pages.blog.description)}</description>`,
        '    <language>en</language>',
        `    <atom:link href="${SITE_URL}/rss.xml" rel="self" type="application/rss+xml"/>`,
        // The newest post's date, not the build time, so builds are repeatable.
        posts[0]
            ? `    <lastBuildDate>${rfc822(posts[0].publishedAt)}</lastBuildDate>`
            : null,
        ...items,
        '  </channel>',
        '</rss>',
        '',
    ]
        .filter(Boolean)
        .join('\n')
}

function oneLine(text: string) {
    return text.replace(/\s+/g, ' ').trim()
}

/** https://llmstxt.org: a markdown map of the site for LLM-based tools. */
export async function llmsTxt() {
    const posts = getPosts()
    const research = await getResearchProjects()
    const openSource = await getOpenSourceProjects()

    const link = (title: string, url: string, notes?: string) =>
        `- [${title}](${url})${notes ? `: ${oneLine(notes)}` : ''}`

    return [
        `# ${AUTHOR.name}`,
        '',
        `> Personal site of ${AUTHOR.name} (${SITE_HOST}): ${AUTHOR.jobTitle.toLowerCase()} at ${AUTHOR.worksFor.name} (${AUTHOR.worksFor.url}), a former startup founder and former Apache Flagon maintainer with a background in political science. He writes about software engineering, distributed systems, ops and learning in public, and lists his open source work and academic research.`,
        '',
        'Every page is static HTML; the links below are canonical URLs.',
        '',
        '## Pages',
        '',
        link('Home', canonicalUrl(pages.home.path), pages.home.description),
        link('About', canonicalUrl(pages.about.path), pages.about.description),
        link('Blog', canonicalUrl(pages.blog.path), pages.blog.description),
        link(
            'Open Source',
            canonicalUrl(pages.openSource.path),
            pages.openSource.description
        ),
        link(
            'Research',
            canonicalUrl(pages.research.path),
            pages.research.description
        ),
        '',
        '## Blog posts',
        '',
        ...posts.map(post =>
            link(
                post.title,
                canonicalUrl(`/blog/${post.slug}`),
                [day(post.publishedAt), post.description]
                    .filter(Boolean)
                    .join('. ')
            )
        ),
        '',
        '## Research',
        '',
        ...research.map(project =>
            link(
                project.subtitle
                    ? `${project.title}${/[?!]$/.test(project.title) ? '' : ':'} ${project.subtitle}`
                    : project.title,
                project.link ??
                    (project.manuscript
                        ? absoluteUrl(project.manuscript)
                        : canonicalUrl(pages.research.path)),
                [
                    project.authors,
                    project.status === 'Published'
                        ? project.publication
                        : 'Working paper',
                    day(project.datePublished).slice(0, 4),
                ]
                    .filter(Boolean)
                    .join('; ')
            )
        ),
        '',
        '## Open source',
        '',
        ...openSource.map(project =>
            link(
                project.title,
                project.github,
                [project.role, project.organization].filter(Boolean).join(', ')
            )
        ),
        '',
        '## Optional',
        '',
        link('RSS feed', `${SITE_URL}/rss.xml`, 'blog posts as RSS 2.0'),
        link('Sitemap', `${SITE_URL}/sitemap.xml`),
        '',
    ].join('\n')
}
