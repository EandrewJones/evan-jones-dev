import { useEffect, useRef } from 'react'
import { toast } from 'sonner'

type Props = {
    html: string
    className?: string
}

/**
 * Renders HTML produced by renderMarkdown at build time. Clicking a heading's
 * permalink copies the absolute URL to the clipboard in addition to the normal
 * hash navigation.
 */
export default function Markdown({ html, className }: Props) {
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

    return (
        <div
            ref={ref}
            className={className}
            dangerouslySetInnerHTML={{ __html: html }}
        />
    )
}
