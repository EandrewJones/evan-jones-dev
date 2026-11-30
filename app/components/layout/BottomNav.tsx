import { RiAtLine } from '@remixicon/react'
import { Link, useLocation } from 'react-router'
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '~/components/ui/dropdown-menu'
import { navLinks, socialLinks } from '~/lib/navigation'
import { cn, normalizePathname } from '~/lib/utils'

// One cell of the bar: icon only, the page name is the accessible label.
// The current page is lit: the icon turns neon fuchsia and glows, with a
// neon bar on the cell's top edge.
const CELL =
    'relative flex h-16 w-full items-center justify-center text-muted-foreground transition-[color,filter] hover:text-foreground'
const LIT = [
    'text-neon hover:text-neon',
    '[filter:drop-shadow(0_0_3px_var(--neon))_drop-shadow(0_0_10px_var(--neon))]',
    'before:absolute before:inset-x-3 before:top-0 before:h-0.5 before:bg-neon',
]

/**
 * Phones and tablets: a bottom tab bar within thumb reach, replacing the
 * sidebar. Its own band, not an overlay: Layout pads the content so it ends
 * at the bar's top edge.
 */
export default function BottomNav() {
    const pathname = normalizePathname(useLocation().pathname)
    return (
        <nav
            data-bottom-nav=""
            aria-label="Site"
            className="not-prose fixed inset-x-0 bottom-0 z-30 border-t bg-background pb-[env(safe-area-inset-bottom)] lg:hidden"
        >
            <ul className="m-0 grid list-none grid-cols-6 p-0">
                {navLinks.map(link => {
                    const active =
                        link.href === '/'
                            ? pathname === '/'
                            : pathname.startsWith(link.href)
                    return (
                        <li key={link.href} className="m-0 p-0">
                            <Link
                                to={link.href}
                                aria-label={link.title}
                                title={link.title}
                                aria-current={active ? 'page' : undefined}
                                className={cn([CELL, active && LIT])}
                            >
                                <link.icon size={22} />
                            </Link>
                        </li>
                    )
                })}
                <li className="m-0 p-0">
                    <DropdownMenu>
                        <DropdownMenuTrigger
                            aria-label="Social links"
                            title="Social links"
                            className={CELL}
                        >
                            <RiAtLine size={22} />
                        </DropdownMenuTrigger>
                        <DropdownMenuContent
                            side="top"
                            align="end"
                            sideOffset={8}
                            className="not-prose w-44"
                        >
                            {socialLinks.map(link => (
                                <DropdownMenuItem key={link.href} asChild>
                                    <a
                                        href={link.href}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="gap-3 text-sm no-underline"
                                    >
                                        <link.icon size={16} />
                                        {link.title}
                                    </a>
                                </DropdownMenuItem>
                            ))}
                        </DropdownMenuContent>
                    </DropdownMenu>
                </li>
            </ul>
        </nav>
    )
}
