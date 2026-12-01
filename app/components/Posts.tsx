import PostCard from '~/components/PostCard'
import type { PostSummary } from '~/lib/types'

type Props = {
    posts: PostSummary[]
}

export default function Posts({ posts }: Props) {
    if (posts.length === 0) {
        return <div className="mx-auto my-8 text-red-500">No posts found.</div>
    }

    return (
        <ul className="my-8 flex list-none flex-col gap-8 p-0">
            {posts.map(post => (
                <li key={post.slug} className="m-0 p-0">
                    <PostCard post={post} />
                </li>
            ))}
        </ul>
    )
}
