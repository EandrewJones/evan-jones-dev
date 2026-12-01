import rehypeShiki from '@shikijs/rehype'
import type { Element, Root as HastRoot } from 'hast'
import { toString as hastToString } from 'hast-util-to-string'
import type { Root as MdastRoot } from 'mdast'
import { toString as mdastToString } from 'mdast-util-to-string'
import rehypeAutolinkHeadings from 'rehype-autolink-headings'
import rehypeSlug from 'rehype-slug'
import rehypeStringify from 'rehype-stringify'
import remarkGfm from 'remark-gfm'
import remarkParse from 'remark-parse'
import remarkRehype from 'remark-rehype'
import { type Plugin, unified } from 'unified'
import { visit } from 'unist-util-visit'
import type { TocEntry } from '~/lib/types'

export type RenderedMarkdown = {
    html: string
    text: string
    toc: TocEntry[]
    wordCount: number
}

// Remix Icon "link-m", appended to each heading as its permalink
const linkIcon: Element = {
    type: 'element',
    tagName: 'svg',
    properties: {
        xmlns: 'http://www.w3.org/2000/svg',
        viewBox: '0 0 24 24',
        fill: 'currentColor',
        ariaHidden: 'true',
    },
    children: [
        {
            type: 'element',
            tagName: 'path',
            properties: {
                d: 'M17.6567 14.8284L16.2425 13.4142L17.6567 12C19.2188 10.4379 19.2188 7.90524 17.6567 6.34314C16.0946 4.78105 13.5619 4.78105 11.9998 6.34314L10.5856 7.75736L9.17139 6.34314L10.5856 4.92893C12.9287 2.58578 16.7277 2.58578 19.0709 4.92893C21.414 7.27208 21.414 11.0711 19.0709 13.4142L17.6567 14.8284ZM14.8282 17.6569L13.414 19.0711C11.0709 21.4142 7.27189 21.4142 4.92875 19.0711C2.5856 16.7279 2.5856 12.9289 4.92875 10.5858L6.34296 9.17157L7.75717 10.5858L6.34296 12C4.78086 13.5621 4.78086 16.0948 6.34296 17.6569C7.90506 19.2189 10.4377 19.2189 11.9998 17.6569L13.414 16.2426L14.8282 17.6569ZM14.8282 7.75736L16.2425 9.17157L9.17139 16.2426L7.75717 14.8284L14.8282 7.75736Z',
            },
            children: [],
        },
    ],
}

const collectText =
    (sink: { text: string }): Plugin<[], MdastRoot> =>
    () =>
    tree => {
        // Join blocks with blank lines so paragraphs don't run together
        sink.text = tree.children.map(node => mdastToString(node)).join('\n\n')
    }

// Pages and posts sit under a page <h1>, so body headings shift until the
// highest one is an h2, whatever level the markdown starts at (`#`, `##` or
// `###`). That keeps one h1 per page and no skipped levels under it.
const normalizeHeadings: Plugin<[], HastRoot> = () => tree => {
    let top = 6
    visit(tree, 'element', node => {
        const match = /^h([1-6])$/.exec(node.tagName)
        if (match) top = Math.min(top, Number(match[1]))
    })
    const shift = 2 - top
    visit(tree, 'element', node => {
        const match = /^h([1-6])$/.exec(node.tagName)
        if (match) {
            node.tagName = `h${Math.min(6, Number(match[1]) + shift)}`
        }
    })
}

// Must run after rehype-slug (for ids) and before rehype-autolink-headings
// (so the heading text doesn't include the anchor).
const collectToc =
    (toc: TocEntry[]): Plugin<[], HastRoot> =>
    () =>
    tree => {
        visit(tree, 'element', node => {
            const match = /^h([1-6])$/.exec(node.tagName)
            if (match && typeof node.properties.id === 'string') {
                toc.push({
                    id: node.properties.id,
                    depth: Number(match[1]),
                    text: hastToString(node),
                })
            }
        })
    }

export type RenderMarkdownOptions = {
    /** Shift headings so the highest is h2; used for page and post bodies. */
    normalizeHeadings?: boolean
}

export async function renderMarkdown(
    markdown: string,
    options: RenderMarkdownOptions = {}
): Promise<RenderedMarkdown> {
    const toc: TocEntry[] = []
    const sink = { text: '' }

    const file = await unified()
        .use(remarkParse)
        .use(remarkGfm)
        .use(collectText(sink))
        .use(remarkRehype)
        // Single dark theme, matching the site; app.css lifts the stock
        // comment colour to a readable contrast. Languages load lazily: with
        // no `langs`, Shiki loads every bundled grammar up front (~4s cold),
        // which can push the first prerender request past React Router's
        // fixed 10s timeout on slower CI machines.
        .use(rehypeShiki, {
            theme: 'tokyo-night',
            langs: [],
            lazy: true,
            fallbackLanguage: 'text',
        })
        .use(options.normalizeHeadings ? [normalizeHeadings] : [])
        .use(rehypeSlug)
        .use(collectToc(toc))
        .use(rehypeAutolinkHeadings, {
            behavior: 'append',
            properties: {
                className: ['heading-anchor'],
                ariaLabel: 'Copy link to section',
            },
            content: linkIcon,
        })
        .use(rehypeStringify)
        .process(markdown)

    const text = sink.text
    return {
        html: String(file),
        text,
        toc,
        wordCount: text.split(/\s+/).filter(Boolean).length,
    }
}
