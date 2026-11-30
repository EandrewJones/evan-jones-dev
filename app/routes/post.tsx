import type { Route } from './+types/post'
import Aside from '~/components/layout/Aside'
import Post from '~/components/Post'
import TableOfContents from '~/components/TableOfContentsInset'
import { getPost } from '~/lib/content.server'

export const meta: Route.MetaFunction = ({ loaderData }) => [
    { title: `${loaderData?.title ?? 'Post'} | Evan Jones dot dev` },
    { name: 'description', content: loaderData?.description ?? '' },
]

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
