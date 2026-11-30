import type { Route } from './+types/home'
import Aside from '~/components/layout/Aside'
import Markdown from '~/components/Markdown'
import ProfileInset from '~/components/ProfileInset'
import { getPage } from '~/lib/content.server'

export const meta: Route.MetaFunction = () => [
    { title: 'Evan Jones dot dev' },
    {
        name: 'description',
        content:
            "Evan Jones' personal site: musings on ops, software engineering, open source, and learning in public.",
    },
]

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
