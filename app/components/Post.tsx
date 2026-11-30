import { RiEditLine, RiTimerLine } from '@remixicon/react'
import Markdown from '~/components/Markdown'
import PostFooter from '~/components/PostFooter'
import type { Post as PostType } from '~/lib/types'
import { calendarDate } from '~/lib/utils'

export default function Post({ post }: { post: PostType }) {
    return (
        <>
            <h1 className="mb-3">{post.title}</h1>
            <div className="mb-6 flex flex-col gap-1 text-sm md:mb-8">
                <div className="flex flex-wrap items-center gap-2">
                    <RiTimerLine className="shrink-0 text-primary" size={15} />
                    <span className="font-bold text-primary">
                        Reading time:
                    </span>
                    <span>
                        {post.wordCount} words, {post.readingTime} min read
                    </span>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <RiEditLine className="shrink-0 text-primary" size={15} />
                    <span className="font-bold text-primary">Last edited:</span>
                    <time>{calendarDate(post.publishedAt)}</time>
                </div>
            </div>
            {post.image && (
                <img
                    className="not-prose float-left m-0 mr-4 aspect-square w-1/3 rounded-lg object-cover"
                    src={post.image.src}
                    width={300}
                    height={300}
                    alt={post.title}
                />
            )}
            {/* mt-0 on the first block keeps it flush with the floated image */}
            <Markdown html={post.html} className="[&>:first-child]:mt-0" />
            <PostFooter post={post} />
        </>
    )
}
