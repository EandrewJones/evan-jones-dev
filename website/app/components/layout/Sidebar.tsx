import Navigation from '~/components/layout/Navigation'
import { cn } from '~/lib/utils'

type Props = {
    /** Mobile drawer state; ignored at lg and up where the sidebar is always shown. */
    open: boolean
}

export default function Sidebar({ open }: Props) {
    return (
        <div
            id="sidebar"
            className={cn([
                'fixed inset-0 top-[72px] right-auto lg:left-[max(0px,calc(50%-45rem))]',
                open ? 'left-0' : '-left-[276px]',
                'w-[16rem] py-6 lg:py-10 pl-8 pr-6 z-20',
                'transition-[left] duration-300',
                'overflow-y-auto',
                'bg-background lg:bg-transparent',
            ])}
        >
            <Navigation />
        </div>
    )
}
