import type { MetaDescriptor } from 'react-router'
import Headshot from '~/images/evan-headshot.jpg'
import { socialLinks } from '~/lib/navigation'
import {
    absoluteUrl,
    AUTHOR,
    canonicalUrl,
    pages,
    SITE_HOST,
    SITE_NAME,
    SITE_URL,
} from '~/lib/site'
import type {
    OpenSourceProject,
    Post,
    PostSummary,
    ResearchProject,
} from '~/lib/types'

// Everything here is a pure function of its arguments (loader data and
// constants), so the prerendered <head> equals the first client render.

type JsonLd = Record<string, unknown>

export type SeoImage = {
    src: string
    alt: string
    width?: number
    height?: number
}

type PageMetaInput = {
    title: string
    description: string
    /** Route path for the canonical URL; omit on pages that shouldn't have one. */
    path?: string
    image?: SeoImage
    type?: 'website' | 'article' | 'profile'
    article?: { publishedTime: string; tags: string[] }
    noindex?: boolean
    jsonLd?: JsonLd[]
}

const PERSON_ID = `${SITE_URL}/#person`
const WEBSITE_ID = `${SITE_URL}/#website`

const twitterHandle = (() => {
    const x = socialLinks.find(link => /twitter\.com|x\.com/.test(link.href))
    const handle = x?.href.split('/').filter(Boolean).pop()
    return handle ? `@${handle}` : undefined
})()

// No designed social card yet, so pages without their own image share the
// headshot (shown as a small "summary" card rather than a large one).
export const defaultImage: SeoImage = {
    src: Headshot,
    alt: AUTHOR.name,
    width: 251,
    height: 214,
}

export function pageMeta(input: PageMetaInput): MetaDescriptor[] {
    const url = input.path === undefined ? undefined : canonicalUrl(input.path)
    const image = input.image ?? defaultImage
    const imageUrl = absoluteUrl(image.src)
    const largeCard = input.image !== undefined

    const tags: MetaDescriptor[] = [
        { title: input.title },
        { name: 'description', content: input.description },
        { property: 'og:site_name', content: SITE_HOST },
        { property: 'og:locale', content: 'en_US' },
        { property: 'og:type', content: input.type ?? 'website' },
        { property: 'og:title', content: input.title },
        { property: 'og:description', content: input.description },
        { property: 'og:image', content: imageUrl },
        { property: 'og:image:alt', content: image.alt },
        {
            name: 'twitter:card',
            content: largeCard ? 'summary_large_image' : 'summary',
        },
        { name: 'twitter:title', content: input.title },
        { name: 'twitter:description', content: input.description },
        { name: 'twitter:image', content: imageUrl },
        { name: 'twitter:image:alt', content: image.alt },
    ]
    if (image.width && image.height) {
        tags.push(
            { property: 'og:image:width', content: String(image.width) },
            { property: 'og:image:height', content: String(image.height) }
        )
    }
    if (url) {
        tags.push(
            { tagName: 'link', rel: 'canonical', href: url },
            { property: 'og:url', content: url }
        )
    }
    if (twitterHandle) {
        tags.push(
            { name: 'twitter:site', content: twitterHandle },
            { name: 'twitter:creator', content: twitterHandle }
        )
    }
    if (input.article) {
        tags.push(
            {
                property: 'article:published_time',
                content: input.article.publishedTime,
            },
            { property: 'article:author', content: canonicalUrl('/about') },
            ...input.article.tags.map(tag => ({
                property: 'article:tag',
                content: tag,
            }))
        )
    }
    if (input.noindex) {
        tags.push({ name: 'robots', content: 'noindex, follow' })
    }
    if (input.jsonLd?.length) {
        tags.push({
            'script:ld+json': {
                '@context': 'https://schema.org',
                '@graph': input.jsonLd,
            },
        })
    }
    return tags
}

// ---------------------------------------------------------------- JSON-LD

const authorRef = {
    '@type': 'Person',
    '@id': PERSON_ID,
    name: AUTHOR.name,
    url: canonicalUrl('/about'),
}

export function personLd(): JsonLd {
    return {
        ...authorRef,
        image: absoluteUrl(Headshot),
        jobTitle: AUTHOR.jobTitle,
        description: AUTHOR.description,
        worksFor: { '@type': 'Organization', ...AUTHOR.worksFor },
        sameAs: socialLinks.map(link => link.href),
    }
}

export function websiteLd(): JsonLd {
    return {
        '@type': 'WebSite',
        '@id': WEBSITE_ID,
        url: canonicalUrl('/'),
        name: SITE_NAME,
        alternateName: SITE_HOST,
        description: pages.home.description,
        inLanguage: 'en',
        author: { '@id': PERSON_ID },
        publisher: { '@id': PERSON_ID },
    }
}

export function profilePageLd(page: {
    path: string
    title: string
    description: string
}): JsonLd {
    return {
        '@type': 'ProfilePage',
        url: canonicalUrl(page.path),
        name: page.title,
        description: page.description,
        isPartOf: { '@id': WEBSITE_ID },
        mainEntity: { '@id': PERSON_ID },
    }
}

/** Home > … > the current page. `trail` excludes Home. */
export function breadcrumbLd(trail: { name: string; path: string }[]): JsonLd {
    return {
        '@type': 'BreadcrumbList',
        itemListElement: [{ name: 'Home', path: '/' }, ...trail].map(
            (crumb, index) => ({
                '@type': 'ListItem',
                position: index + 1,
                name: crumb.name,
                item: canonicalUrl(crumb.path),
            })
        ),
    }
}

/** A collection page (blog, research, open source) and its items. */
export function collectionLd(
    page: { path: string; title: string; description: string },
    type: 'Blog' | 'CollectionPage',
    items: JsonLd[]
): JsonLd {
    return {
        '@type': type,
        url: canonicalUrl(page.path),
        name: page.title,
        description: page.description,
        isPartOf: { '@id': WEBSITE_ID },
        author: authorRef,
        ...(type === 'Blog'
            ? { blogPost: items }
            : {
                  mainEntity: {
                      '@type': 'ItemList',
                      itemListElement: items.map((item, index) => ({
                          '@type': 'ListItem',
                          position: index + 1,
                          item,
                      })),
                  },
              }),
    }
}

export function blogPostingLd(post: PostSummary | Post): JsonLd {
    const url = canonicalUrl(`/blog/${post.slug}`)
    return {
        '@type': 'BlogPosting',
        '@id': `${url}#article`,
        url,
        mainEntityOfPage: url,
        headline: post.title,
        description: post.description || undefined,
        datePublished: post.publishedAt,
        dateModified: post.publishedAt,
        image: post.image ? absoluteUrl(post.image.src) : undefined,
        keywords: post.categories.length ? post.categories : undefined,
        wordCount: 'wordCount' in post ? post.wordCount : undefined,
        inLanguage: 'en',
        author: authorRef,
        publisher: authorRef,
    }
}

export function scholarlyArticleLd(project: ResearchProject): JsonLd {
    const file = project.manuscript
        ? absoluteUrl(project.manuscript)
        : undefined
    return {
        '@type': 'ScholarlyArticle',
        headline: project.title,
        name: project.title,
        alternativeHeadline: project.subtitle,
        abstract: project.description,
        author: (project.authors ?? AUTHOR.name)
            .split(',')
            .map(name => ({ '@type': 'Person', name: name.trim() })),
        datePublished: project.datePublished,
        creativeWorkStatus: project.status,
        isPartOf: project.publication
            ? { '@type': 'CreativeWork', name: project.publication }
            : undefined,
        url: project.link ?? file ?? canonicalUrl('/research'),
        sameAs: project.link,
        encoding: file
            ? {
                  '@type': 'MediaObject',
                  contentUrl: file,
                  encodingFormat: 'application/pdf',
              }
            : undefined,
        image: project.image ? absoluteUrl(project.image.src) : undefined,
        keywords: project.categories.length ? project.categories : undefined,
    }
}

export function softwareLd(project: OpenSourceProject): JsonLd {
    return {
        '@type': 'SoftwareSourceCode',
        name: project.title,
        description: project.description,
        codeRepository: project.github,
        url: project.github,
        keywords: project.categories.length ? project.categories : undefined,
        sourceOrganization: project.organization
            ? { '@type': 'Organization', name: project.organization }
            : undefined,
    }
}
