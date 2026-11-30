import { Link } from 'react-router'
import BannerDark from '~/images/evan-jones-logo-dark.png'
import BannerLight from '~/images/evan-jones-logo-light.png'

export function Logo() {
    return (
        <Link to="/" className="flex items-center">
            <span className="sr-only">Evan Jones&apos;s Site</span>
            <img
                src={BannerLight}
                alt="evan jones.dev logo"
                className="m-0 w-52 -translate-x-1 dark:hidden"
            />
            <img
                src={BannerDark}
                alt="evan jones.dev logo"
                className="m-0 hidden w-52 -translate-x-1 dark:block"
            />
        </Link>
    )
}
