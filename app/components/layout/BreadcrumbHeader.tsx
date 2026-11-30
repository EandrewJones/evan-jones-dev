import { useLocation } from 'react-router'
import { navLinks } from '~/lib/navigation'
import { normalizePathname } from '~/lib/utils'

/** Page <h1> for top-level pages; nested pages (e.g. a post) render their own. */
export default function BreadcrumbHeader() {
    const pathname = normalizePathname(useLocation().pathname)
    const title = navLinks.find(link => link.href === pathname)?.title
    if (!title) return null

    return <h1 className="font-serif">{title}</h1>
}
