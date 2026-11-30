import type { Route } from './+types/home'
import Aside from '~/components/layout/Aside'
import Markdown from '~/components/Markdown'
import ProfileInset from '~/components/ProfileInset'
import { getPage } from '~/lib/content.server'
import { pageMeta, personLd, websiteLd } from '~/lib/seo'
import { pages } from '~/lib/site'

export const meta: Route.MetaFunction = () =>
    pageMeta({
        ...pages.home,
        jsonLd: [websiteLd(), personLd()],
    })

export async function loader() {
    return getPage('home')
}

export default function Home({ loaderData }: Route.ComponentProps) {
    return (
        <>
            <Markdown html={loaderData.html} />
            <Aside>
                <ProfileInset />
            </Aside>
        </>
    )
}
