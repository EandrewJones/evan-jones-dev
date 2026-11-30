import { sitemapXml } from '~/lib/crawl-files.server'

// Prerendered to build/client/sitemap.xml.
export function loader() {
    return new Response(sitemapXml(), {
        headers: { 'Content-Type': 'application/xml; charset=utf-8' },
    })
}
