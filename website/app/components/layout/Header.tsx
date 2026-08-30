import { Logo } from '~/components/brand/Logo'
import { ModeToggle } from '~/components/brand/ModeToggle'
import { cn } from '~/lib/utils'

export function Header() {
    return (
        <header
            className={cn([
                'fixed top-0 w-full h-[72px] z-30',
                'bg-background lg:bg-transparent backdrop-blur-md',
                'border-b',
            ])}
        >
            <div className="mx-auto h-full max-w-8xl">
                <div className="mx-4 h-full lg:mx-0 lg:px-8">
                    <div className="relative flex h-full items-center justify-between">
                        <Logo />
                        <ModeToggle />
                    </div>
                </div>
            </div>
        </header>
    )
}
