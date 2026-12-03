import { Suspense, useEffect, useRef } from 'react'
import { toast } from 'sonner'
import type { MarkdownSegment } from '~/lib/types'
import { WIDGET_MIN_HEIGHTS, WIDGETS } from '~/widgets/registry'
import WidgetFrame from '~/widgets/WidgetFrame'

/** Pass `html` for a plain body, or `segments` for a post with widgets. */
type Props = { className?: string } & (
    | { html: string; segments?: never }
    | { segments: MarkdownSegment[]; html?: never }
)

/**
 * Renders HTML produced by renderMarkdown at build time, with any widgets
 * between its segments. Clicking a heading's permalink copies the absolute
 * URL to the clipboard in addition to the normal hash navigation.
 */
export default function Markdown({ html, segments, className }: Props) {
    const ref = useRef<HTMLDivElement>(null)
    useEffect(() => {
        const container = ref.current
        if (!container) return

        const onClick = (event: MouseEvent) => {
            const anchor = (event.target as HTMLElement).closest(
                'a.heading-anchor'
            )
            if (!anchor) return
            const href = anchor.getAttribute('href')
            if (!href) return

            const url = new URL(href, window.location.href).toString()
            // The clipboard can refuse (unfocused page, denied permission,
            // insecure context); say so instead of claiming a copy.
            const copy = navigator.clipboard?.writeText(url)
            if (!copy) {
                toast('Copy this link to share the section', {
                    description: url,
                })
                return
            }
            copy.then(
                () =>
                    toast('Link copied to clipboard!', {
                        description: url,
                        duration: 1500,
                    }),
                () =>
                    toast('Copy this link to share the section', {
                        description: url,
                    })
            )
        }

        container.addEventListener('click', onClick)
        return () => container.removeEventListener('click', onClick)
    }, [])

    if (segments === undefined) {
        return (
            <div
                ref={ref}
                className={className}
                dangerouslySetInnerHTML={{ __html: html }}
            />
        )
    }

    return (
        <div ref={ref} className={className}>
            {segments.map((segment, i) =>
                segment.type === 'html' ? (
                    // `contents` drops the wrapper from layout, so the prose
                    // flows as if it were one block of HTML.
                    <div
                        key={i}
                        className="contents"
                        dangerouslySetInnerHTML={{ __html: segment.html }}
                    />
                ) : (
                    <Widget key={i} segment={segment} />
                )
            )}
        </div>
    )
}

function Widget({
    segment,
}: {
    segment: Extract<MarkdownSegment, { type: 'widget' }>
}) {
    const Component = WIDGETS[segment.name]
    return (
        <Suspense
            fallback={
                <WidgetFrame
                    name={segment.name}
                    minHeight={WIDGET_MIN_HEIGHTS[segment.name]}
                />
            }
        >
            <Component props={segment.props} />
        </Suspense>
    )
}
