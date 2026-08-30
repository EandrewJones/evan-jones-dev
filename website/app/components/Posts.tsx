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
                    <div className="relative overflow-hidden">
                        <Link
                            to={`/blog/${post.slug}`}
                            className="flex flex-col items-center gap-3 p-4 no-underline md:flex-row md:gap-6"
                        >
                            {post.image && (
                                <div className="w-full md:w-1/3">
                                    <img
                                        className="mx-auto my-0 h-auto w-full max-w-[150px] overflow-hidden rounded border-2 border-ring/60"
                                        src={post.image.src}
                                        width={post.image.width}
                                        height={post.image.height}
                                        alt=""
                                        loading="lazy"
                                    />
                                </div>
                            )}
                            <div className="flex w-full flex-col gap-2 md:w-2/3">
                                <time className="text-xs font-bold text-primary">
                                    {calendarDate(post.publishedAt)}
                                </time>
                                <strong className="block font-serif text-xl">
                                    {post.title}
                                </strong>
                                <p className="my-0 text-sm font-light">
                                    {post.description}
                                </p>
                                {post.categories.length > 0 && (
                                    <ul className="m-0 mt-2 flex list-none flex-wrap gap-2 p-0">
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
                            </div>
                        </Link>
                    </div>
                </li>
            ))}
        </ul>
    )
}
