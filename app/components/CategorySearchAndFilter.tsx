import type { Dispatch, SetStateAction } from 'react'
import { Separator } from '~/components/ui/separator'
import { Tag } from '~/components/ui/tag'
import { cn } from '~/lib/utils'

interface CategorySearchAndFilterProps {
    tags: string[]
    toggleTag: (tag: string) => void
    queryValue: string
    searchQuery: string
    setQuery: Dispatch<SetStateAction<string>>
    visibleTags: Set<string>
    searchPlaceholder?: string
}

export default function CategorySearchAndFilter({
    tags,
    toggleTag,
    queryValue,
    searchQuery,
    setQuery,
    visibleTags,
    searchPlaceholder = 'Search posts',
}: CategorySearchAndFilterProps) {
    const lowerQuery = searchQuery.toLowerCase()
    return (
        <div className="flex-col border bg-background/60 backdrop-blur-sm">
            <div className="grid gap-4 px-4 py-8 sm:px-6">
                <h5
                    className={cn([
                        'leading-6',
                        'text-center text-muted-foreground',
                        'font-semibold uppercase tracking-[0.08em] text-xs',
                    ])}
                >
                    Search & Filter
                </h5>
                <form onSubmit={event => event.preventDefault()}>
                    <input
                        className={cn([
                            'w-full px-2.5 py-2',
                            'border border-input bg-transparent',
                            'text-sm text-foreground',
                            'transition-[border-color] hover:border-ring focus:border-neon',
                        ])}
                        type="search"
                        value={queryValue}
                        onChange={event =>
                            setQuery(event.currentTarget.value.toLowerCase())
                        }
                        name="q"
                        aria-label={searchPlaceholder}
                        placeholder={searchPlaceholder}
                    />
                </form>
                <Separator className="mx-auto my-2 w-3/4" />
                <ul className="m-0 flex list-none flex-wrap gap-1 p-0">
                    {tags.map(tag => {
                        const selected = lowerQuery.includes(tag.toLowerCase())
                        return (
                            <Tag
                                key={tag}
                                tag={tag}
                                onClick={() => toggleTag(tag)}
                                selected={selected}
                                disabled={!selected && !visibleTags.has(tag)}
                            />
                        )
                    })}
                </ul>
            </div>
        </div>
    )
}
