import type { ReactNode } from 'react'
import { Drizzle } from '~/components/atmosphere/Drizzle'
import { Fog } from '~/components/atmosphere/Fog'
import { RainGlass } from '~/components/atmosphere/RainGlass'
import { useRainPreference } from '~/hooks/useRainPreference'
import BottomNav from './BottomNav'
import BreadcrumbHeader from './BreadcrumbHeader'
import { Header } from './Header'
import Sidebar from './Sidebar'

export default function Layout({ children }: { children: ReactNode }) {
    const [rainOn] = useRainPreference()

    return (
        <div>
            {/* Behind everything; the 雨 sign switches the rain and drizzle. */}
            <Fog />
            {rainOn && <Drizzle />}
            {rainOn && <RainGlass />}
            <Header />
            {/* below lg the content stops at the top of the bottom tab bar */}
            <div className="relative z-[1] pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pb-0">
                <div className="mx-auto max-w-8xl px-4 pt-[72px] sm:px-6 md:px-8">
                    <Sidebar />
                    <main className="lg:pl-56">
                        <section className="mx-auto max-w-none px-0 py-6 lg:px-16 lg:py-10 xl:ml-0 xl:mr-[20rem]">
                            <article className="min-h-[calc(100vh-19rem)] max-w-none">
                                <BreadcrumbHeader />
                                {children}
                            </article>
                        </section>
                    </main>
                </div>
            </div>
            <BottomNav />
        </div>
    )
}
