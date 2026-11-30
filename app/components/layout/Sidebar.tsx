import Navigation from '~/components/layout/Navigation'
import { cn } from '~/lib/utils'

/** Desktop (lg+) left column. Phones and tablets use BottomNav instead. */
export default function Sidebar() {
    return (
        <div
            id="sidebar"
            className={cn([
                'fixed inset-0 top-[72px] right-auto hidden lg:block',
                'left-[max(0px,calc(50%-45rem))] w-[16rem] py-10 pl-8 pr-6 z-20',
                'overflow-y-auto',
            ])}
        >
            <Navigation />
        </div>
    )
}
