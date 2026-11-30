import { Link } from 'react-router'
import type { PostSummary } from '~/lib/types'
import { calendarDate, cn } from '~/lib/utils'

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
                <li
                    key={post.slug}
                    className={cn([
                        'm-0 p-0',
                        'border bg-card/40',
                        'transition-[transform,box-shadow] duration-300 ease-in-out hover:-translate-y-2 cursor-pointer',
                        'shadow-lg hover:shadow-primary/30 dark:hover:shadow-primary/10',
                    ])}
                >
                    {/* flow-root contains the floated image when the text is shorter than it */}
                    <Link
                        to={`/blog/${post.slug}`}
                        className="flow-root p-4 no-underline"
                    >
                        {post.image && (
                            <img
                                className="not-prose float-left my-0 mb-1 mr-4 h-auto w-20 rounded border-2 border-ring/60 sm:mb-2 sm:mr-6 sm:w-[150px]"
                                src={post.image.src}
                                width={post.image.width}
                                height={post.image.height}
                                alt=""
                                loading="lazy"
                            />
                        )}
                        <time className="block text-xs font-bold text-primary">
                            {calendarDate(post.publishedAt)}
                        </time>
                        {/* Below sm the image shrinks so the title's long words
                            fit beside it (hyphenating on the narrowest screens),
                            and its bottom margin is small so lines that drop
                            below it clear the float and run full width. */}
                        <strong className="mt-2 block font-serif text-xl hyphens-auto">
                            {post.title}
                        </strong>
                        <p className="my-2 text-sm font-light">
                            {post.description}
                        </p>
                        {post.categories.length > 0 && (
                            <ul className="m-0 mt-4 flex list-none flex-wrap gap-2 p-0">
                                {post.categories.map(category => (
                                    <li
                                        key={category}
                                        className="mx-0 border bg-card/60 px-2 py-1 text-xs font-medium text-primary"
                                    >
                                        {category}
                                    </li>
                                ))}
                            </ul>
                        )}
                    </Link>
                </li>
            ))}
        </ul>
    )
}
