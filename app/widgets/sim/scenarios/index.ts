import type { Scenario } from '~/widgets/sim/scenario'
import zombieFenced from '~/widgets/sim/scenarios/zombie-fenced'
import type { EventKind } from '~/widgets/sim/types'

/**
 * A staged run with captions. Each caption sits on Run step `n` and names an
 * event of that step (`expect`, from `owner` if given); a test checks every
 * one against the real engine, so a new engine version that moves the story
 * fails the test instead of the post.
 */
export type GuidedScenario = {
    id: string
    title: string
    /** Shown before the run starts (and at step 0). */
    intro: string
    scenario: Scenario
    captions: { n: number; expect: EventKind; owner?: number; text: string }[]
}

export const GUIDED: Record<string, GuidedScenario> = {
    [zombieFenced.id]: zombieFenced,
}

export function guided(id: string): GuidedScenario {
    const g = GUIDED[id]
    if (!g) throw new Error(`unknown guided scenario "${id}"`)
    return g
}
