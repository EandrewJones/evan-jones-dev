import { type ReactNode, useState } from 'react'
import { useLocation } from 'react-router'
import { Drizzle } from '~/components/atmosphere/Drizzle'
import { Fog } from '~/components/atmosphere/Fog'
import { RainGlass } from '~/components/atmosphere/RainGlass'
import { useRainPreference } from '~/hooks/useRainPreference'
import BreadcrumbHeader from './BreadcrumbHeader'
import { Header } from './Header'
import Sidebar from './Sidebar'

export default function Layout({ children }: { children: ReactNode }) {
    // The drawer remembers which page it was opened on, so navigating (a
    // pathname change) closes it without needing an effect.
    const [openedOn, setOpenedOn] = useState<string | null>(null)
    const { pathname } = useLocation()
    const navOpen = openedOn === pathname
    const [rainOn] = useRainPreference()

    return (
        <div>
            {/* Behind everything; the 雨 sign switches the rain and drizzle. */}
            <Fog />
            {rainOn && <Drizzle />}
            {rainOn && <RainGlass />}
            <Header
                navOpen={navOpen}
                onToggleNav={() => setOpenedOn(navOpen ? null : pathname)}
            />
            <div className="relative z-[1]">
                <div className="mx-auto max-w-8xl px-4 pt-[72px] sm:px-6 md:px-8">
                    {navOpen && (
                        <button
                            type="button"
                            aria-label="Close navigation"
                            onClick={() => setOpenedOn(null)}
                            className="fixed inset-0 top-[72px] z-10 cursor-default bg-background/60 backdrop-blur-sm lg:hidden"
                        />
                    )}
                    <Sidebar open={navOpen} />
                    <main className="lg:pl-56">
                        <section className="mx-auto max-w-none px-0 py-6 lg:px-16 lg:py-10 xl:ml-0 xl:mr-[15.5rem]">
                            <article className="min-h-[calc(100vh-19rem)] max-w-none">
                                <BreadcrumbHeader />
                                {children}
                            </article>
                        </section>
                    </main>
                </div>
            </div>
        </div>
    )
}
