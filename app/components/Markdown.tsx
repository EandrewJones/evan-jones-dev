import { useEffect, useRef } from 'react'
import { useToast } from '~/components/ui/use-toast'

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
    const { toast } = useToast()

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
            navigator.clipboard?.writeText(url)
            toast({
                title: 'Link copied to clipboard!',
                description: url,
                duration: 1500,
            })
        }

        container.addEventListener('click', onClick)
        return () => container.removeEventListener('click', onClick)
    }, [toast])

    return (
        <div
            ref={ref}
            className={className}
            dangerouslySetInnerHTML={{ __html: html }}
        />
    )
}
