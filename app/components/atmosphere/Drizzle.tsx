/** Faint streaks of rain at the left and right edges (desktop only). */
export function Drizzle() {
    return (
        <div
            className="atmo-drizzle hidden md:block"
            data-atmosphere="drizzle"
            aria-hidden="true"
        >
            <div className="atmo-streaks far" />
            <div className="atmo-streaks" />
        </div>
    )
}
