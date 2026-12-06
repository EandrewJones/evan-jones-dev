import { expect, test } from 'vitest'
import { PHASE_NAMES } from '~/widgets/sim/types'
import {
    nodesForPhase,
    STATES,
    TRANSITIONS,
    WALKTHROUGHS,
} from '~/widgets/state-machine/model'

const stateIds = new Set(STATES.map(s => s.id))

test('eleven states, S1 to S11, once each', () => {
    expect(STATES.map(s => s.id)).toEqual(
        Array.from({ length: 11 }, (_, i) => `S${i + 1}`)
    )
})

test('T1 to T26 each appear exactly once', () => {
    expect(TRANSITIONS.map(t => t.id)).toEqual(
        Array.from({ length: 26 }, (_, i) => `T${i + 1}`)
    )
})

test('every transition joins defined states', () => {
    for (const t of TRANSITIONS) {
        expect(t.from === '*' || stateIds.has(t.from), t.id).toBe(true)
        expect(stateIds.has(t.to), t.id).toBe(true)
        expect(t.trigger.length, t.id).toBeGreaterThan(0)
        expect(t.action.length, t.id).toBeGreaterThan(0)
    }
    expect(TRANSITIONS.find(t => t.id === 'T24')?.from).toBe('*')
})

test('walkthroughs follow connected transitions', () => {
    const byId = new Map(TRANSITIONS.map(t => [t.id, t]))
    expect(WALKTHROUGHS.length).toBeGreaterThan(0)
    for (const w of WALKTHROUGHS) {
        expect(w.steps.length, w.name).toBeGreaterThan(1)
        w.steps.forEach((step, i) => {
            const t = byId.get(step.t)
            expect(t, `${w.name} step ${i}`).toBeDefined()
            if (i === 0) return
            const prev = byId.get(w.steps[i - 1].t)!
            const ok =
                t!.from === '*' ||
                t!.from === prev.to ||
                // T20 lands in Batching or Idle; either may follow.
                (prev.id === 'T20' && t!.from === 'S5')
            expect(ok, `${w.name}: ${prev.id} then ${t!.id}`).toBe(true)
        })
    }
})

test('every engine phase lights defined states', () => {
    for (const phase of PHASE_NAMES) {
        const nodes = nodesForPhase(phase)
        expect(nodes.length, phase).toBeGreaterThan(0)
        for (const n of nodes) expect(stateIds.has(n), phase).toBe(true)
    }
    expect(nodesForPhase('serving')).toEqual(['S5', 'S6', 'S7', 'S8', 'S9'])
    expect(nodesForPhase('closed')).toEqual(['S11'])
})
