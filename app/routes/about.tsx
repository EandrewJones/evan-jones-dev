import type { Route } from './+types/about'
import Aside from '~/components/layout/Aside'
import Markdown from '~/components/Markdown'
import ProfileInset from '~/components/ProfileInset'
import { getPage } from '~/lib/content.server'
import {
    breadcrumbLd,
    pageMeta,
    personLd,
    profilePageLd,
    websiteLd,
} from '~/lib/seo'
import { pages } from '~/lib/site'

export const meta: Route.MetaFunction = () =>
    pageMeta({
        ...pages.about,
        type: 'profile',
        jsonLd: [
            websiteLd(),
            personLd(),
            profilePageLd(pages.about),
            breadcrumbLd([{ name: 'About', path: pages.about.path }]),
        ],
    })

export async function loader() {
    return getPage('about')
}

export default function About({ loaderData }: Route.ComponentProps) {
    return (
        <>
            <Markdown html={loaderData.html} />
            <Aside>
                <ProfileInset />
            </Aside>
        </>
    )
}
