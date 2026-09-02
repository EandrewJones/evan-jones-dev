import { PencilLine, Timer } from 'lucide-react'
import Markdown from '~/components/Markdown'
import type { Post as PostType } from '~/lib/types'
import { calendarDate } from '~/lib/utils'

export default function Post({ post }: { post: PostType }) {
    return (
        <>
            <h1 className="mb-3 font-serif">{post.title}</h1>
            <div className="mb-8 text-sm">
                <div className="inline-flex items-center gap-2">
                    <Timer className="text-primary" size={15} />
                    <span className="font-bold text-primary">
                        Reading time:{' '}
                    </span>
                    <span>
                        {post.wordCount} words, {post.readingTime} min read
                    </span>
                </div>
                <span className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <PencilLine className="text-primary" size={15} />
                    <span className="font-bold text-primary">Last edited: </span>
                    <time>{calendarDate(post.publishedAt)}</time>
                </span>
            </div>
            {post.image && (
                <img
                    className="float-left m-0 mr-4 aspect-square w-1/3 rounded-lg object-cover"
                    src={post.image.src}
                    width={300}
                    height={300}
                    alt={post.title}
                />
            )}
            {/* mt-0 on the first block keeps it flush with the floated image */}
            <Markdown html={post.html} className="[&>:first-child]:mt-0" />
        </>
    )
}
