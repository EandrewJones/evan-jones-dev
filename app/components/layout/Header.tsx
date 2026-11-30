import { RiCloseLine, RiMenuLine } from '@remixicon/react'
import { Logo } from '~/components/brand/Logo'
import { RainSign } from '~/components/brand/RainSign'
import { Button } from '~/components/ui/button'
import { cn } from '~/lib/utils'

type Props = {
    navOpen: boolean
    onToggleNav: () => void
}

export function Header({ navOpen, onToggleNav }: Props) {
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
                        <div className="flex items-center gap-3">
                            <RainSign />
                            <Button
                                variant="ghost"
                                size="icon"
                                className="size-10 lg:hidden"
                                onClick={onToggleNav}
                                aria-expanded={navOpen}
                                aria-controls="sidebar"
                                aria-label={
                                    navOpen
                                        ? 'Close navigation'
                                        : 'Open navigation'
                                }
                            >
                                {navOpen ? (
                                    <RiCloseLine className="size-[1.4rem]" />
                                ) : (
                                    <RiMenuLine className="size-[1.4rem]" />
                                )}
                            </Button>
                        </div>
                    </div>
                </div>
            </div>
        </header>
    )
}
