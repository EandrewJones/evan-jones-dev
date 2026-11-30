import { Link, useLocation } from 'react-router'
import {
    NavigationMenu,
    NavigationMenuItem,
    NavigationMenuLink,
    NavigationMenuList,
    navigationMenuTriggerStyle,
} from '~/components/ui/navigation-menu'
import { Separator } from '~/components/ui/separator'
import { navLinks, socialLinks } from '~/lib/navigation'
import { cn, normalizePathname } from '~/lib/utils'

// Shared row style: full-width, 14px, explicit colour transitions (no
// transition-all), positioned so the active row can draw its neon bar.
const NAV_ITEM =
    'relative h-auto w-full justify-start gap-3 px-3 py-2 text-[14px] font-normal transition-[color,background-color] focus:bg-transparent'

function NavigationList() {
    const pathname = normalizePathname(useLocation().pathname)
    return (
        <NavigationMenuList className="w-[200px] flex-col items-start">
            {navLinks.map(link => {
                const active =
                    link.href === '/'
                        ? pathname === '/'
                        : pathname.startsWith(link.href)

                return (
                    <NavigationMenuItem
                        key={link.href}
                        className="m-0 w-full p-0"
                    >
                        <NavigationMenuLink
                            asChild
                            className={cn([
                                navigationMenuTriggerStyle(),
                                NAV_ITEM,
                                active
                                    ? [
                                          'bg-neon/10 text-foreground hover:bg-neon/15 focus:bg-neon/10',
                                          // the lit sign: a glowing neon bar on the left
                                          'before:absolute before:inset-y-1.5 before:left-0 before:w-0.5 before:bg-neon',
                                          'before:shadow-[0_0_6px_var(--neon),0_0_14px_var(--neon)]',
                                      ]
                                    : 'bg-transparent text-muted-foreground hover:text-foreground',
                            ])}
                        >
                            <Link
                                to={link.href}
                                aria-current={active ? 'page' : undefined}
                            >
                                <link.icon size={18} />
                                {link.title}
                            </Link>
                        </NavigationMenuLink>
                    </NavigationMenuItem>
                )
            })}
        </NavigationMenuList>
    )
}

function SocialList() {
    return (
        <NavigationMenuList className="w-[200px] flex-col items-start">
            {socialLinks.map(link => (
                <NavigationMenuItem key={link.href} className="m-0 w-full p-0">
                    <NavigationMenuLink
                        target="_blank"
                        rel="noopener noreferrer"
                        href={link.href}
                        className={cn([
                            navigationMenuTriggerStyle(),
                            NAV_ITEM,
                            'bg-transparent text-muted-foreground hover:text-foreground',
                        ])}
                    >
                        <link.icon size={18} />
                        {link.title}
                    </NavigationMenuLink>
                </NavigationMenuItem>
            ))}
        </NavigationMenuList>
    )
}

export default function Navigation() {
    return (
        <NavigationMenu
            className="not-prose flex-col border bg-background/60 p-2 backdrop-blur-sm"
            orientation="vertical"
        >
            <NavigationList />
            <Separator className="my-4 w-3/4" />
            <SocialList />
        </NavigationMenu>
    )
}
