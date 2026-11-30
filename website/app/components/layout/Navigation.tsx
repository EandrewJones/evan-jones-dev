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
                        className={cn([
                            'px-0 py-2 m-0 w-full border-l-2',
                            active
                                ? 'border-ring bg-primary/10'
                                : 'border-transparent hover:border-ring/60 hover:bg-secondary/70',
                        ])}
                    >
                        <NavigationMenuLink
                            asChild
                            className={cn([
                                navigationMenuTriggerStyle(),
                                'bg-transparent gap-4 font-bold',
                                active
                                    ? 'text-primary'
                                    : 'text-accent-foreground/70 hover:text-accent-foreground focus:text-accent-foreground',
                            ])}
                        >
                            <Link to={link.href}>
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
                <NavigationMenuItem
                    key={link.href}
                    className="m-0 w-full px-0 py-2 hover:bg-secondary/70"
                >
                    <NavigationMenuLink
                        target="_blank"
                        rel="noopener noreferrer"
                        href={link.href}
                        className={cn([
                            navigationMenuTriggerStyle(),
                            'bg-transparent gap-4 font-bold',
                            'text-accent-foreground/70 hover:text-accent-foreground focus:text-accent-foreground',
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
            className="not-prose flex-col border bg-card/40"
            orientation="vertical"
        >
            <NavigationList />
            <Separator className="my-4 w-3/4" />
            <SocialList />
        </NavigationMenu>
    )
}
