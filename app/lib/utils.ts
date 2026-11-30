import { type ClassValue, clsx } from 'clsx'
import { matchSorter, rankings } from 'match-sorter'
import { twMerge } from 'tailwind-merge'
import type { SearchableDocument } from '~/lib/types'

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs))
}

const calendarFormat = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
})

// Always formats in UTC so prerendered HTML matches what the browser renders
// regardless of where either one runs.
export function calendarDate(value: string) {
    const iso = /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00Z` : value
    return calendarFormat.format(new Date(iso))
}

// Prerendering sees "/about/" (it writes about/index.html) while browsers
// visit "/about"; compare routes on the normalized form so both agree.
export function normalizePathname(pathname: string) {
    return pathname.replace(/\/+$/, '') || '/'
}

/** Plain-text summary for a meta description, cut on a word boundary. */
export function excerpt(text: string, max = 160) {
    const flat = text.replace(/\s+/g, ' ').trim()
    if (flat.length <= max) return flat
    const cut = flat.slice(0, max - 1)
    return `${cut.slice(0, cut.lastIndexOf(' ')).replace(/[,;:.]$/, '')}…`
}

export function escapeRegExp(text: string) {
    return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export function filterDocuments<T extends SearchableDocument>(
    documents: T[],
    searchString: string
) {
    if (!searchString) return documents

    const options = {
        keys: [
            { key: 'categories', threshold: rankings.CONTAINS },
            { key: 'description', threshold: rankings.CONTAINS },
            { key: 'title', threshold: rankings.CONTAINS },
        ],
    }

    const allResults = matchSorter(documents, searchString, options)
    const words = new Set(searchString.split(' ').filter(Boolean))
    if (words.size < 2) {
        return allResults
    }

    // With several words, also require each word to match on its own and
    // intersect those results, so "react remix" narrows rather than widens.
    const wordOptions = {
        keys: options.keys.map(key => ({
            ...key,
            maxRanking: rankings.CASE_SENSITIVE_EQUAL,
            threshold: rankings.WORD_STARTS_WITH,
        })),
    }
    const [firstWord, ...restWords] = words
    let perWordResults = matchSorter(documents, firstWord, wordOptions)
    for (const word of restWords) {
        const matches = matchSorter(perWordResults, word, wordOptions)
        perWordResults = perWordResults.filter(r => matches.includes(r))
    }

    return Array.from(new Set([...allResults, ...perWordResults]))
}
