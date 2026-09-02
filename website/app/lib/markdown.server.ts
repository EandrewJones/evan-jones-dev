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

// lucide "link" icon, appended to each heading as its permalink
const linkIcon: Element = {
    type: 'element',
    tagName: 'svg',
    properties: {
        xmlns: 'http://www.w3.org/2000/svg',
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: '2',
        strokeLinecap: 'round',
        strokeLinejoin: 'round',
        ariaHidden: 'true',
    },
    children: [
        {
            type: 'element',
            tagName: 'path',
            properties: {
                d: 'M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71',
            },
            children: [],
        },
        {
            type: 'element',
            tagName: 'path',
            properties: {
                d: 'M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71',
            },
            children: [],
        },
    ],
}

const collectText =
    (sink: { text: string }): Plugin<[], MdastRoot> =>
    () =>
    tree => {
        sink.text = mdastToString(tree)
    }

// Post pages render their own <h1> title, so body headings shift down one
// level (h1 -> h2, ...) to keep a single h1 per page and a visible size
// hierarchy under the title.
const demoteHeadings: Plugin<[], HastRoot> = () => tree => {
    visit(tree, 'element', node => {
        const match = /^h([1-5])$/.exec(node.tagName)
        if (match) {
            node.tagName = `h${Number(match[1]) + 1}`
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
    /** Shift headings down one level (h1 -> h2, ...); used for post bodies. */
    demoteHeadings?: boolean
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
        // Dual-theme highlighting via CSS variables; app.css picks the
        // palette per theme so toggling is instant with zero client JS.
        .use(rehypeShiki, {
            themes: { light: 'github-light', dark: 'github-dark' },
            defaultColor: false,
        })
        .use(options.demoteHeadings ? [demoteHeadings] : [])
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
