import type { Route } from './+types/open-source'
import CategorySearchAndFilter from '~/components/CategorySearchAndFilter'
import Aside from '~/components/layout/Aside'
import Markdown from '~/components/Markdown'
import OpenSourceProjects from '~/components/OpenSourceProjects'
import { useCategorySearch } from '~/hooks/useCategorySearch'
import {
    collectCategories,
    getOpenSourceProjects,
    getPage,
} from '~/lib/content.server'
import { breadcrumbLd, collectionLd, pageMeta, softwareLd } from '~/lib/seo'
import { pages } from '~/lib/site'

export const meta: Route.MetaFunction = ({ loaderData }) => [
    ...pageMeta({
        ...pages.openSource,
        jsonLd: [
            collectionLd(
                pages.openSource,
                'CollectionPage',
                (loaderData?.projects ?? []).map(softwareLd)
            ),
            breadcrumbLd([
                { name: 'Open Source', path: pages.openSource.path },
            ]),
        ],
    }),
    {
        name: 'keywords',
        content:
            'open source software, object storage, byzantine fault recovery, data provenance, user instrumentation, Kubernetes, telemetry, rust, python, bayesian non-parametrics',
    },
]

export async function loader() {
    const projects = await getOpenSourceProjects()
    return {
        intro: (await getPage('open-source')).html,
        projects,
        tags: collectCategories(projects),
    }
}

export default function OpenSource({ loaderData }: Route.ComponentProps) {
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
            <OpenSourceProjects projects={search.matches} />
            <Aside>
                <CategorySearchAndFilter {...filterProps} />
            </Aside>
        </>
    )
}
