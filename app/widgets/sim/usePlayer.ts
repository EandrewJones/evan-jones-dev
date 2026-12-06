import { useEffect, useReducer, useState } from 'react'
import { loadSim } from '~/widgets/sim/load'
import { createPlayer, type Player } from '~/widgets/sim/player'
import type { Scenario } from '~/widgets/sim/scenario'

/**
 * A simulator player for a widget. Nothing loads until `start()`; the first
 * render (prerender and hydration) is always the idle state. Unmounting
 * disposes it (timer stopped, session freed).
 */
export function usePlayer(scenario: Scenario): Player {
    const [, rerender] = useReducer((x: number) => x + 1, 0)
    const [player] = useState(() =>
        createPlayer(() => loadSim(scenario.sim), scenario, rerender)
    )
    useEffect(() => () => player.dispose(), [player])
    return player
}
