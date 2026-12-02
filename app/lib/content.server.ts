import fs from 'node:fs'
import path from 'node:path'
import matter from 'gray-matter'
import { imageSize } from '~/lib/image-size.server'
import { renderMarkdown } from '~/lib/markdown.server'
import type {
    ImageMeta,
    OpenSourceProject,
    Page,
    Post,
    PostSeries,
    PostSummary,
    ResearchProject,
} from '~/lib/types'
import { excerpt } from '~/lib/utils'

const CONTENT_DIR = path.resolve('content')
const PUBLIC_DIR = path.resolve('public')
const WORDS_PER_MINUTE = 200

type Entry = {
    file: string
    slug: string
    data: Record<string, unknown>
    body: string
}

function readEntry(file: string): Entry {
    const { data, content } = matter(fs.readFileSync(file, 'utf8'))
    return {
        file: path.relative(CONTENT_DIR, file),
        slug: path.basename(file, '.md'),
        data,
        body: content,
    }
}

function readCollection(dir: string): Entry[] {
    const full = path.join(CONTENT_DIR, dir)
    return fs
        .readdirSync(full)
        .filter(file => file.endsWith('.md'))
        .sort()
        .map(file => readEntry(path.join(full, file)))
}

function requireString(entry: Entry, key: string): string {
    const value = optionalString(entry, key)
    if (!value) {
        throw new Error(
            `content/${entry.file}: missing required frontmatter field "${key}"`
        )
    }
    return value
}

function requireBoolean(entry: Entry, key: string): boolean {
    const value = entry.data[key]
    if (typeof value !== 'boolean') {
        throw new Error(
            `${entry.file}: frontmatter "${key}" must be true or false`
        )
    }
    return value
}

function optionalString(entry: Entry, key: string): string | undefined {
    const value = entry.data[key]
    // YAML parses unquoted dates (2021-08-21) as Date objects
    if (value instanceof Date) return value.toISOString()
    if (typeof value === 'number') return String(value)
    return typeof value === 'string' && value ? value : undefined
}

function stringList(entry: Entry, key: string): string[] {
    const value = entry.data[key]
    return Array.isArray(value) ? value.map(String) : []
}

function series(entry: Entry): PostSeries | undefined {
    const name = optionalString(entry, 'series')
    const part = entry.data.seriesPart
    if (!name && part === undefined) return undefined
    if (!name || !Number.isInteger(part) || (part as number) < 1) {
        throw new Error(
            `content/${entry.file}: "series" needs a name and "seriesPart" a whole number from 1`
        )
    }
    return { name, part: part as number }
}

function imageMeta(src: string | undefined): ImageMeta | undefined {
    if (!src) return undefined
    const { width, height } = imageSize(
        fs.readFileSync(path.join(PUBLIC_DIR, src))
    )
    return { src, width, height }
}

function byDateDesc(a: string, b: string) {
    return b.localeCompare(a)
}

export async function getPage(
    name: 'home' | 'about' | 'blog' | 'research' | 'open-source'
): Promise<Page> {
    const entry = readEntry(path.join(CONTENT_DIR, `${name}.md`))
    const { html } = await renderMarkdown(entry.body, {
        normalizeHeadings: true,
    })
    return { html }
}

function toPostSummary(entry: Entry): PostSummary {
    return {
        slug: entry.slug,
        title: requireString(entry, 'title'),
        description: optionalString(entry, 'description') ?? '',
        publishedAt: requireString(entry, 'publishedAt'),
        image: imageMeta(optionalString(entry, 'image')),
        categories: stringList(entry, 'categories'),
        series: series(entry),
        related: stringList(entry, 'related'),
    }
}

export function getPosts(): PostSummary[] {
    return readCollection('posts')
        .map(toPostSummary)
        .sort(
            (a, b) =>
                byDateDesc(a.publishedAt, b.publishedAt) ||
                // Series parts published together list newest part first.
                (b.series?.part ?? 0) - (a.series?.part ?? 0)
        )
}

export async function getPost(slug: string): Promise<Post | null> {
    if (!/^[\w-]+$/.test(slug)) return null
    const file = path.join(CONTENT_DIR, 'posts', `${slug}.md`)
    if (!fs.existsSync(file)) return null

    const entry = readEntry(file)
    const summary = toPostSummary(entry)
    const posts = getPosts()
    const bySlug = new Map(posts.map(p => [p.slug, p]))
    const related = summary.related.map(other => {
        const post = bySlug.get(other)
        if (!post || other === slug) {
            throw new Error(
                `content/${entry.file}: "related" names "${other}", which is not another post`
            )
        }
        return post
    })
    const next =
        summary.series &&
        posts.find(
            p =>
                p.series?.name === summary.series!.name &&
                p.series.part === summary.series!.part + 1
        )
    const { segments, text, toc, wordCount } = await renderMarkdown(
        entry.body,
        { normalizeHeadings: true }
    ).catch(error => {
        throw new Error(`content/${entry.file}: ${error.message}`, {
            cause: error,
        })
    })
    return {
        ...summary,
        next,
        related: related.filter(p => p.slug !== next?.slug),
        segments,
        excerpt: excerpt(text),
        toc,
        wordCount,
        readingTime: Math.max(1, Math.ceil(wordCount / WORDS_PER_MINUTE)),
    }
}

export async function getResearchProjects(): Promise<ResearchProject[]> {
    const projects = await Promise.all(
        readCollection('research').map(async entry => {
            const { html, text } = await renderMarkdown(entry.body)
            const status = optionalString(entry, 'status')
            return {
                slug: entry.slug,
                title: requireString(entry, 'title'),
                subtitle: optionalString(entry, 'subtitle'),
                authors: optionalString(entry, 'authors'),
                status: status === 'Published' ? 'Published' : 'Working Paper',
                publication: optionalString(entry, 'publication'),
                datePublished: requireString(entry, 'datePublished'),
                link: optionalString(entry, 'link'),
                manuscript: optionalString(entry, 'manuscript'),
                slides: optionalString(entry, 'slides'),
                image: imageMeta(optionalString(entry, 'image')),
                categories: stringList(entry, 'categories'),
                description: text,
                descriptionHtml: html,
            } satisfies ResearchProject
        })
    )
    return projects.sort((a, b) => byDateDesc(a.datePublished, b.datePublished))
}

export async function getOpenSourceProjects(): Promise<OpenSourceProject[]> {
    const projects = await Promise.all(
        readCollection('open-source').map(async entry => {
            const { html, text } = await renderMarkdown(entry.body)
            return {
                slug: entry.slug,
                title: requireString(entry, 'title'),
                role: optionalString(entry, 'role'),
                organization: optionalString(entry, 'organization'),
                github: requireString(entry, 'github'),
                active: requireBoolean(entry, 'active'),
                priority: Number(
                    entry.data.priority ?? Number.MAX_SAFE_INTEGER
                ),
                image: imageMeta(optionalString(entry, 'image')),
                categories: stringList(entry, 'categories'),
                description: text,
                descriptionHtml: html,
            } satisfies OpenSourceProject
        })
    )
    return projects.sort(
        (a, b) => a.priority - b.priority || a.title.localeCompare(b.title)
    )
}

/** Unique category names in order of first appearance. */
export function collectCategories(items: { categories: string[] }[]) {
    return Array.from(new Set(items.flatMap(item => item.categories)))
}
