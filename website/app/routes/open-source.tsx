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

export const meta: Route.MetaFunction = () => [
    { title: 'Open Source | Evan Jones dot dev' },
    {
        name: 'keywords',
        content:
            'open source software, user instrumentation, Kubernetes, telemetry, rust, python, bayesian non-parametrics',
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

    return (
        <>
            <Markdown html={intro} />
            <OpenSourceProjects projects={search.matches} />
            <Aside>
                <CategorySearchAndFilter
                    tags={tags}
                    toggleTag={search.toggleTag}
                    queryValue={search.queryValue}
                    setQuery={search.setQuery}
                    searchQuery={search.query}
                    visibleTags={search.visibleTags}
                    searchPlaceholder="Search projects"
                />
            </Aside>
        </>
    )
}
