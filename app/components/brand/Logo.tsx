import { Link } from 'react-router'

/** "evanjones.dev" as a neon sign; it flickers on once at load (see app.css). */
export function Logo() {
    return (
        <Link to="/" className="logo" aria-label="evanjones.dev, home">
            <span className="logo-name">evanjones</span>
            <span className="logo-tld">.dev</span>
        </Link>
    )
}
