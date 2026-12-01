import PostCard from '~/components/PostCard'
import type { Post } from '~/lib/types'

/**
 * End-of-post links: the next part of the post's series, then any posts
 * named in its `related` frontmatter. Renders nothing when there are none.
 */
export default function PostFooter({ post }: { post: Post }) {
    const { next, related, series } = post
    if (!next && related.length === 0) return null

    return (
        <nav
            aria-label="More posts"
            className="not-prose clear-both mt-12 flex flex-col gap-8 border-t border-border pt-8"
        >
            {next && series && (
                <section>
                    <h2 className="m-0 mb-4 text-sm font-bold tracking-[0.08em] text-primary uppercase">
                        Next in series
                    </h2>
                    <PostCard
                        post={next}
                        eyebrow={`${series.name} · Part ${series.part + 1}`}
                        className="border-primary/60"
                    />
                </section>
            )}
            {related.length > 0 && (
                <section>
                    <h2 className="m-0 mb-4 text-sm font-bold tracking-[0.08em] text-primary uppercase">
                        Related posts
                    </h2>
                    <ul className="m-0 flex list-none flex-col gap-6 p-0">
                        {related.map(p => (
                            <li key={p.slug} className="m-0 p-0">
                                <PostCard post={p} />
                            </li>
                        ))}
                    </ul>
                </section>
            )}
        </nav>
    )
}
