import type { Route } from './+types/research'
import CategorySearchAndFilter from '~/components/CategorySearchAndFilter'
import Aside from '~/components/layout/Aside'
import Markdown from '~/components/Markdown'
import ResearchProjects from '~/components/ResearchProjects'
import { useCategorySearch } from '~/hooks/useCategorySearch'
import {
    collectCategories,
    getPage,
    getResearchProjects,
} from '~/lib/content.server'
import {
    breadcrumbLd,
    collectionLd,
    pageMeta,
    scholarlyArticleLd,
} from '~/lib/seo'
import { pages } from '~/lib/site'

export const meta: Route.MetaFunction = ({ loaderData }) => [
    ...pageMeta({
        ...pages.research,
        jsonLd: [
            collectionLd(
                pages.research,
                'CollectionPage',
                (loaderData?.projects ?? []).map(scholarlyArticleLd)
            ),
            breadcrumbLd([{ name: 'Research', path: pages.research.path }]),
        ],
    }),
    {
        name: 'keywords',
        content:
            'research projects, manuscripts, political science, genomics, chinese foreign policy, bayesian statistics',
    },
]

export async function loader() {
    const projects = await getResearchProjects()
    return {
        intro: (await getPage('research')).html,
        projects,
        tags: collectCategories(projects),
    }
}

export default function Research({ loaderData }: Route.ComponentProps) {
    const { intro, projects, tags } = loaderData
    const search = useCategorySearch(projects, tags)

    // The aside's panel at xl and up; a compact search + tag dropdown above
    // the list below that.
    const filterProps = {
        tags,
        toggleTag: search.toggleTag,
        queryValue: search.queryValue,
        setQuery: search.setQuery,
        searchQuery: search.query,
        visibleTags: search.visibleTags,
        searchPlaceholder: 'Search projects',
    }

    return (
        <>
            <Markdown html={intro} />
            <div className="not-prose my-6 xl:hidden">
                <CategorySearchAndFilter {...filterProps} compact />
            </div>
            <ResearchProjects projects={search.matches} />
            <Aside>
                <CategorySearchAndFilter {...filterProps} />
            </Aside>
        </>
    )
}
