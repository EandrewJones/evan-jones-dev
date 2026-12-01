import type { Dispatch, SetStateAction } from 'react'
import { RiArrowDownSLine } from '@remixicon/react'
import { Button } from '~/components/ui/button'
import {
    DropdownMenu,
    DropdownMenuCheckboxItem,
    DropdownMenuContent,
    DropdownMenuTrigger,
} from '~/components/ui/dropdown-menu'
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
    /** one row: search box plus a tag dropdown (phones and tablets) */
    compact?: boolean
}

export default function CategorySearchAndFilter({
    tags,
    toggleTag,
    queryValue,
    searchQuery,
    setQuery,
    visibleTags,
    searchPlaceholder = 'Search posts',
    compact = false,
}: CategorySearchAndFilterProps) {
    const lowerQuery = searchQuery.toLowerCase()
    const isSelected = (tag: string) => lowerQuery.includes(tag.toLowerCase())
    const search = (
        <form
            className="min-w-0 flex-1"
            onSubmit={event => event.preventDefault()}
        >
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
    )

    if (compact) {
        const selectedCount = tags.filter(isSelected).length
        return (
            <div className="not-prose flex gap-2">
                {search}
                <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                        <Button
                            variant="outline"
                            className="h-auto gap-1.5 border-input px-3 py-2 text-sm"
                        >
                            Tags{selectedCount > 0 && ` (${selectedCount})`}
                            <RiArrowDownSLine aria-hidden="true" />
                        </Button>
                    </DropdownMenuTrigger>
                    {/* Always opens downward (no flipping above the page),
                        nearly full width, at most 16rem tall and never past
                        the bottom of the screen; long lists scroll inside. */}
                    <DropdownMenuContent
                        side="bottom"
                        align="end"
                        avoidCollisions={false}
                        sideOffset={6}
                        className="not-prose grid w-[calc(100vw-2rem)] max-h-[min(16rem,var(--radix-dropdown-menu-content-available-height))] content-start sm:grid-cols-2"
                    >
                        {tags.map(tag => {
                            const selected = isSelected(tag)
                            return (
                                <DropdownMenuCheckboxItem
                                    key={tag}
                                    checked={selected}
                                    disabled={
                                        !selected && !visibleTags.has(tag)
                                    }
                                    onCheckedChange={() => toggleTag(tag)}
                                    // keep the menu open to pick several tags
                                    onSelect={event => event.preventDefault()}
                                >
                                    {tag}
                                </DropdownMenuCheckboxItem>
                            )
                        })}
                    </DropdownMenuContent>
                </DropdownMenu>
            </div>
        )
    }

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
                    Search & Filter
                </h2>
                {search}
                <Separator className="mx-auto my-2 w-3/4" />
                <ul className="m-0 flex list-none flex-wrap gap-1 p-0">
                    {tags.map(tag => {
                        const selected = isSelected(tag)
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
