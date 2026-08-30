import type { Route } from './+types/about'
import Aside from '~/components/layout/Aside'
import Markdown from '~/components/Markdown'
import ProfileInset from '~/components/ProfileInset'
import { getPage } from '~/lib/content.server'

export const meta: Route.MetaFunction = () => [
    { title: 'About | Evan Jones dot dev' },
    {
        name: 'description',
        content:
            'Who Evan Jones is: software engineer, principal investigator, former founder, recovering political scientist.',
    },
]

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
