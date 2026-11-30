import type { Route } from './+types/post'
import Aside from '~/components/layout/Aside'
import Post from '~/components/Post'
import TableOfContents from '~/components/TableOfContentsInset'
import { getPost } from '~/lib/content.server'
import { blogPostingLd, breadcrumbLd, pageMeta } from '~/lib/seo'
import { pages, SITE_NAME } from '~/lib/site'

export const meta: Route.MetaFunction = ({ loaderData: post }) => {
    if (!post) return pageMeta({ ...pages.blog, noindex: true })
    const path = `/blog/${post.slug}`
    return pageMeta({
        title: `${post.title} | ${SITE_NAME}`,
        description: post.description || post.excerpt,
        path,
        type: 'article',
        image: post.image && {
            src: post.image.src,
            alt: post.title,
            width: post.image.width,
            height: post.image.height,
        },
        article: { publishedTime: post.publishedAt, tags: post.categories },
        jsonLd: [
            blogPostingLd(post),
            breadcrumbLd([
                { name: 'Blog', path: pages.blog.path },
                { name: post.title, path },
            ]),
        ],
    })
}

export async function loader({ params }: Route.LoaderArgs) {
    const post = await getPost(params.slug)
    if (!post) {
        throw new Response('Not Found', { status: 404 })
    }
    return post
}

export default function PostRoute({ loaderData: post }: Route.ComponentProps) {
    return (
        <>
            <Post post={post} />
            <Aside>
                <TableOfContents headers={post.toc} />
            </Aside>
        </>
    )
}
