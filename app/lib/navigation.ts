import type { ComponentType } from 'react'
import {
    RiFlaskLine,
    RiGitBranchLine,
    RiHome5Line,
    RiQuillPenLine,
    RiUser3Line,
} from '@remixicon/react'
import { GitHubIcon, LinkedInIcon, XIcon } from '~/components/brand/BrandIcons'

export type NavLink = {
    title: string
    href: string
    icon: ComponentType<{ size?: number | string; className?: string }>
}

// Sidebar entries. BreadcrumbHeader also uses `title` as the page <h1>, so a
// new top-level route needs an entry here and in app/routes.ts.
export const navLinks: NavLink[] = [
    { title: 'Home', href: '/', icon: RiHome5Line },
    { title: 'About', href: '/about', icon: RiUser3Line },
    { title: 'Blog', href: '/blog', icon: RiQuillPenLine },
    { title: 'Open Source', href: '/open-source', icon: RiGitBranchLine },
    { title: 'Research', href: '/research', icon: RiFlaskLine },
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
