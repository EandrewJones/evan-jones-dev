import type { ReactNode } from 'react'
import { WIDGET_CAPTIONS, type WidgetName } from '~/widgets/names'

/**
 * The box every post widget sits in: full column width (outside the 80ch
 * text cap), the card border, a reserved height (Tailwind `min-h-*`
 * classes, which may differ by breakpoint), and its caption.
 */
export default function WidgetFrame({
    name,
    minHeight,
    children,
}: {
    name: WidgetName
    minHeight: string
    children?: ReactNode
}) {
    return (
        <figure className="not-prose my-8 flex flex-col border bg-card/85">
            <div className={`flex flex-col p-4 sm:p-5 ${minHeight}`}>
                {children}
            </div>
            <figcaption className="border-t px-4 py-2 text-xs text-muted-foreground sm:px-5">
                {WIDGET_CAPTIONS[name]}
            </figcaption>
        </figure>
    )
}
