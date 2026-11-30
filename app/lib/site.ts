// Site-wide identity and URL rules shared by route `meta`, JSON-LD and the
// build-time files (sitemap.xml, robots.txt, llms.txt, rss.xml).

export const SITE_URL = 'https://evanjones.dev'
export const SITE_NAME = 'Evan Jones dot dev'
export const SITE_HOST = 'evanjones.dev'

export const AUTHOR = {
    name: 'Evan Jones',
    jobTitle: 'Founding Senior Staff Engineer',
    worksFor: { name: 'Homa', url: 'https://tryhoma.com' },
    description:
        'Founding senior staff engineer at Homa, former startup founder, open source maintainer (Apache Flagon, Kubernetes), and recovering political scientist.',
}

// Titles and descriptions for the top-level pages. Route `meta`, llms.txt and
// the sitemap all read these, so a page is described the same way everywhere.
export const pages = {
    home: {
        path: '/',
        title: SITE_NAME,
        description:
            "Evan Jones' personal site: musings on software engineering, open source, and learning in public.",
    },
    about: {
        path: '/about',
        title: `About | ${SITE_NAME}`,
        description:
            'Who Evan Jones is: founding senior staff engineer at Homa, former founder, recovering political scientist.',
    },
    blog: {
        path: '/blog',
        title: `Blog | ${SITE_NAME}`,
        description:
            'Writing by Evan Jones on ops, LLM and agent systems, distributed systems, design patterns in real code, engineering leadership, and learning in public.',
    },
    openSource: {
        path: '/open-source',
        title: `Open Source | ${SITE_NAME}`,
        description:
            'Open source projects Evan Jones maintains and contributes to, from the Apache Flagon suite to Kubernetes projects such as blixt and the Serving Working Group.',
    },
    research: {
        path: '/research',
        title: `Research | ${SITE_NAME}`,
        description:
            "Evan Jones' research: political science papers on Chinese foreign policy and international relations, Bayesian methods, and genomics.",
    },
} as const

/**
 * The canonical absolute URL for a route path. Cloudflare Pages serves
 * `about/index.html` at `/about/` and 308-redirects `/about` there, so every
 * non-root page is canonical with a trailing slash (whether the path came in
 * as `/about` from a browser or `/about/` from the prerender).
 */
export function canonicalUrl(path: string) {
    const trimmed = path.replace(/\/+$/, '')
    return trimmed ? `${SITE_URL}${trimmed}/` : `${SITE_URL}/`
}

/** An absolute URL for a file path such as `/images/content/x.png`. */
export function absoluteUrl(path: string) {
    return new URL(path, SITE_URL).href
}
