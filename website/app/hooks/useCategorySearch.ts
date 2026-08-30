import { useCallback, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import type { SearchableDocument } from '~/lib/types'
import { escapeRegExp, filterDocuments } from '~/lib/utils'

/**
 * Free-text + category-tag filtering shared by the blog, research, and
 * open-source lists. The query is seeded from `?q=` on first render.
 */
export function useCategorySearch<T extends SearchableDocument>(
    items: T[],
    allTags: string[]
) {
    const [searchParams] = useSearchParams()
    const [queryValue, setQuery] = useState(() => searchParams.get('q') ?? '')
    const query = queryValue.trim()

    const matches = useMemo(
        () => filterDocuments(items, query),
        [items, query]
    )

    const toggleTag = useCallback((tag: string) => {
        setQuery(current => {
            const expression = new RegExp(escapeRegExp(tag), 'ig')
            const next = expression.test(current)
                ? current.replace(expression, '')
                : `${current} ${tag}`
            return next.replace(/\s+/g, ' ').trim()
        })
    }, [])

    const visibleTags = query
        ? new Set(matches.flatMap(item => item.categories))
        : new Set(allTags)

    return { matches, query, queryValue, setQuery, toggleTag, visibleTags }
}
