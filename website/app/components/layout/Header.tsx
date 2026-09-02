import { Menu, X } from 'lucide-react'
import { Logo } from '~/components/brand/Logo'
import { ModeToggle } from '~/components/brand/ModeToggle'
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
                        <div className="flex items-center gap-2">
                            <Button
                                variant="ghost"
                                size="icon"
                                className="lg:hidden"
                                onClick={onToggleNav}
                                aria-expanded={navOpen}
                                aria-controls="sidebar"
                            >
                                {navOpen ? (
                                    <X className="size-[1.4rem]" />
                                ) : (
                                    <Menu className="size-[1.4rem]" />
                                )}
                                <span className="sr-only">
                                    Toggle navigation
                                </span>
                            </Button>
                            <Logo />
                        </div>
                        <ModeToggle />
                    </div>
                </div>
            </div>
        </header>
    )
}
