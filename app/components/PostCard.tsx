import { Link } from 'react-router'
import type { PostSummary } from '~/lib/types'
import { calendarDate, cn } from '~/lib/utils'

type Props = {
    post: PostSummary
    /** Small line above the title, e.g. "Next in series". Replaces the date. */
    eyebrow?: string
    className?: string
}

/** A linked post card: the blog list item and the end-of-post links. */
export default function PostCard({ post, eyebrow, className }: Props) {
    return (
        <div
            className={cn([
                'm-0 p-0',
                'border bg-card/85',
                'transition-[transform,box-shadow] duration-300 ease-in-out hover:-translate-y-1 cursor-pointer',
                'hover:shadow-[0_10px_30px_-12px_color-mix(in_oklch,var(--neon)_55%,transparent)]',
                className,
            ])}
        >
            {/* flow-root contains the floated image when the text is shorter than it */}
            <Link
                to={`/blog/${post.slug}`}
                className="flow-root p-4 no-underline"
            >
                {post.image && (
                    <img
                        className="not-prose float-left my-0 mb-1 mr-4 h-auto w-20 border border-border sm:mb-2 sm:mr-6 sm:w-[150px]"
                        src={post.image.src}
                        width={post.image.width}
                        height={post.image.height}
                        alt=""
                        loading="lazy"
                    />
                )}
                {eyebrow ? (
                    <span className="block text-xs tracking-[0.02em] text-date">
                        {eyebrow}
                    </span>
                ) : (
                    <time className="block text-xs tracking-[0.02em] text-date">
                        {calendarDate(post.publishedAt)}
                    </time>
                )}
                {/* Below sm the image shrinks so the title's long words
                    fit beside it (hyphenating on the narrowest screens),
                    and its bottom margin is small so lines that drop
                    below it clear the float and run full width. */}
                <strong className="mt-2 block text-[17px] leading-snug hyphens-auto">
                    {post.title}
                </strong>
                <p className="my-2 text-sm text-muted-foreground">
                    {post.description}
                </p>
                {post.categories.length > 0 && (
                    <ul className="m-0 mt-4 flex list-none flex-wrap gap-2 p-0">
                        {post.categories.map(category => (
                            <li
                                key={category}
                                className="m-0 border px-2 py-0.5 text-xs tracking-[0.02em] text-chart-2"
                            >
                                {category}
                            </li>
                        ))}
                    </ul>
                )}
            </Link>
        </div>
    )
}
