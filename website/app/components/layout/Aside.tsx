import type { ReactNode } from 'react'

/**
 * Right-hand column. Fixed-position and only shown at xl and up. Opts out of
 * the body's `prose` styles since it holds UI, not article text.
 */
export default function Aside({ children }: { children: ReactNode }) {
    return (
        <aside className="not-prose fixed bottom-0 right-[max(0px,calc(50%-45rem))] top-[72px] z-10 hidden w-[19.5rem] flex-col gap-8 overflow-y-auto px-8 py-6 lg:py-10 xl:flex">
            {children}
        </aside>
    )
}
