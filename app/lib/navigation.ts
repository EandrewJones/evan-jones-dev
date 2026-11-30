import type { ComponentType } from 'react'
import { GitBranch, Home, Microscope, Pen, UserRound } from 'lucide-react'
import { GitHubIcon, LinkedInIcon, XIcon } from '~/components/brand/BrandIcons'

export type NavLink = {
    title: string
    href: string
    icon: ComponentType<{ size?: number; className?: string }>
}

// Sidebar entries. BreadcrumbHeader also uses `title` as the page <h1>, so a
// new top-level route needs an entry here and in app/routes.ts.
export const navLinks: NavLink[] = [
    { title: 'Home', href: '/', icon: Home },
    { title: 'About', href: '/about', icon: UserRound },
    { title: 'Blog', href: '/blog', icon: Pen },
    { title: 'Open Source', href: '/open-source', icon: GitBranch },
    { title: 'Research', href: '/research', icon: Microscope },
]

export const socialLinks: NavLink[] = [
    {
        title: 'GitHub',
        href: 'https://github.com/EandrewJones',
        icon: GitHubIcon,
    },
    {
        title: 'LinkedIn',
        href: 'https://www.linkedin.com/in/evan-jones-38b06869/',
        icon: LinkedInIcon,
    },
    {
        title: 'Twitter/X',
        href: 'https://twitter.com/EandrewJones',
        icon: XIcon,
    },
]
