import { RiEditLine, RiTimerLine } from '@remixicon/react'
import Markdown from '~/components/Markdown'
import PostFooter from '~/components/PostFooter'
import type { Post as PostType } from '~/lib/types'
import { calendarDate, cn } from '~/lib/utils'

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
                    className={cn(
                        'not-prose m-0 rounded-lg',
                        // Wide covers span the text column; squarer images
                        // float at a fixed height and the text wraps them.
                        post.image.width / post.image.height >= 1.5
                            ? 'mb-8 block h-auto w-full max-w-[80ch]'
                            : 'float-left mr-4 mb-2 h-48 w-auto sm:h-64'
                    )}
                    src={post.image.src}
                    width={post.image.width}
                    height={post.image.height}
                    alt={post.title}
                />
            )}
            <Markdown
                // A new post gets fresh widgets, not the last post's state.
                key={post.slug}
                segments={post.segments}
                // The first block may sit inside an HTML segment's wrapper.
                className="[&>:first-child]:mt-0 [&>.contents:first-child>:first-child]:mt-0"
            />
            <PostFooter post={post} />
        </>
    )
}
