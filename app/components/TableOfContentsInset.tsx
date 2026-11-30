import type { TocEntry } from '~/lib/types'
import { cn } from '~/lib/utils'

interface TableOfContentsProps {
    headers: TocEntry[]
}

export default function TableOfContents({ headers }: TableOfContentsProps) {
    if (headers.length === 0) return null
    const minDepth = Math.min(...headers.map(header => header.depth))

    return (
        <div className="flex-col border bg-background/60 backdrop-blur-sm">
            <div className="grid gap-4 px-4 py-8 sm:px-6">
                <h2
                    className={cn([
                        'leading-6',
                        'text-center text-muted-foreground',
                        'font-semibold uppercase tracking-[0.08em] text-xs',
                    ])}
                >
                    On this page
                </h2>
                <div className="flex flex-col">
                    {headers.map(header => (
                        <a
                            key={header.id}
                            href={`#${header.id}`}
                            className={cn([
                                'py-0.5 text-sm leading-5',
                                'text-muted-foreground transition-[color] hover:text-foreground',
                                'no-underline',
                                'group',
                            ])}
                        >
                            <span className="text-neon/60 group-hover:text-neon">
                                {'.'.repeat(2 * (header.depth - minDepth))}{' '}
                            </span>
                            {header.text}
                        </a>
                    ))}
                </div>
            </div>
        </div>
    )
}
