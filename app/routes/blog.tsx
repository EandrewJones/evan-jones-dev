import type { Route } from './+types/blog'
import CategorySearchAndFilter from '~/components/CategorySearchAndFilter'
import Aside from '~/components/layout/Aside'
import Markdown from '~/components/Markdown'
import Posts from '~/components/Posts'
import { useCategorySearch } from '~/hooks/useCategorySearch'
import { collectCategories, getPage, getPosts } from '~/lib/content.server'

export const meta: Route.MetaFunction = () => [
    { title: 'Blog | Evan Jones dot dev' },
    {
        name: 'keywords',
        content:
            'software engineering, DevSecOps, machine learning, LLMs, programming, professional development, public sector',
    },
]

export async function loader() {
    const posts = getPosts()
    return {
        intro: (await getPage('blog')).html,
        posts,
        tags: collectCategories(posts),
    }
}

export default function Blog({ loaderData }: Route.ComponentProps) {
    const { intro, posts, tags } = loaderData
    const search = useCategorySearch(posts, tags)

    return (
        <>
            <Markdown html={intro} />
            <Posts posts={search.matches} />
            <Aside>
                <CategorySearchAndFilter
                    tags={tags}
                    toggleTag={search.toggleTag}
                    queryValue={search.queryValue}
                    setQuery={search.setQuery}
                    searchQuery={search.query}
                    visibleTags={search.visibleTags}
                />
            </Aside>
        </>
    )
}
