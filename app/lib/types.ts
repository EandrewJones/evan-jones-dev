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

export type Page = {
    html: string
}

export type PostSummary = SearchableDocument & {
    slug: string
    publishedAt: string
    image?: ImageMeta
}

export type Post = PostSummary & {
    html: string
    /** Plain-text opening of the body; the meta description fallback. */
    excerpt: string
    toc: TocEntry[]
    wordCount: number
    readingTime: number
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
