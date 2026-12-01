import type { Route } from './+types/blog'
import CategorySearchAndFilter from '~/components/CategorySearchAndFilter'
import Aside from '~/components/layout/Aside'
import Markdown from '~/components/Markdown'
import Posts from '~/components/Posts'
import { useCategorySearch } from '~/hooks/useCategorySearch'
import { collectCategories, getPage, getPosts } from '~/lib/content.server'
import { blogPostingLd, breadcrumbLd, collectionLd, pageMeta } from '~/lib/seo'
import { pages } from '~/lib/site'

export const meta: Route.MetaFunction = ({ loaderData }) => [
    ...pageMeta({
        ...pages.blog,
        jsonLd: [
            collectionLd(
                pages.blog,
                'Blog',
                (loaderData?.posts ?? []).map(blogPostingLd)
            ),
            breadcrumbLd([{ name: 'Blog', path: pages.blog.path }]),
        ],
    }),
    {
        name: 'keywords',
        content:
            'software engineering, distributed systems, databases, object storage, AI agents, agent memory security, DevSecOps, machine learning, LLMs, programming, professional development, public sector',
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

    // The aside's panel at xl and up; a compact search + tag dropdown above
    // the list below that.
    const filterProps = {
        tags,
        toggleTag: search.toggleTag,
        queryValue: search.queryValue,
        setQuery: search.setQuery,
        searchQuery: search.query,
        visibleTags: search.visibleTags,
    }

    return (
        <>
            <Markdown html={intro} />
            <div className="not-prose my-6 xl:hidden">
                <CategorySearchAndFilter {...filterProps} compact />
            </div>
            <Posts posts={search.matches} />
            <Aside>
                <CategorySearchAndFilter {...filterProps} />
            </Aside>
        </>
    )
}
