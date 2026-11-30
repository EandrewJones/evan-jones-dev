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

export const meta: Route.MetaFunction = () => [
    { title: 'Research | Evan Jones dot dev' },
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

    return (
        <>
            <Markdown html={intro} />
            <ResearchProjects projects={search.matches} />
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
