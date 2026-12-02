import type { WidgetName } from '~/widgets/names'

export type SearchableDocument = {
    title: string
    description: string
    categories: string[]
}

export type ImageMeta = {
    src: string
    width: number
    height: number
}

export type TocEntry = {
    id: string
    depth: number
    text: string
}

/** A post body split around its widgets (see renderMarkdown). */
export type MarkdownSegment =
    | { type: 'html'; html: string }
    | { type: 'widget'; name: WidgetName; props: Record<string, string> }

export type Page = {
    html: string
}

export type PostSeries = {
    name: string
    /** 1-based position within the series. */
    part: number
}

export type PostSummary = SearchableDocument & {
    slug: string
    publishedAt: string
    image?: ImageMeta
    series?: PostSeries
    /** Slugs from frontmatter `related`, checked against existing posts. */
    related: string[]
}

export type Post = Omit<PostSummary, 'related'> & {
    segments: MarkdownSegment[]
    /** Plain-text opening of the body; the meta description fallback. */
    excerpt: string
    toc: TocEntry[]
    wordCount: number
    readingTime: number
    /** The post after this one in its series, if it exists yet. */
    next?: PostSummary
    related: PostSummary[]
}

export type ResearchProject = SearchableDocument & {
    slug: string
    subtitle?: string
    authors?: string
    status: 'Working Paper' | 'Published'
    publication?: string
    datePublished: string
    link?: string
    manuscript?: string
    slides?: string
    image?: ImageMeta
    descriptionHtml: string
}

export type OpenSourceProject = SearchableDocument & {
    slug: string
    role?: string
    organization?: string
    github: string
    /** whether the owner is currently working on it (badge on the card) */
    active: boolean
    priority: number
    image?: ImageMeta
    descriptionHtml: string
}
