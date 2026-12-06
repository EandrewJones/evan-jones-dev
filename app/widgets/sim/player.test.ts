import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { createPlayer, TICK_MS } from '~/widgets/sim/player'
import type { Scenario } from '~/widgets/sim/scenario'
import { nodeSim } from '~/widgets/sim/test-engine'
import { lastEvents } from '~/widgets/sim/views/EventFeed'

const seed7: Scenario = {
    sim: '0.1',
    schema: 1,
    run: { seed: 7 },
    overrides: [],
}
const load = () => Promise.resolve(nodeSim())

beforeEach(() => {
    vi.useFakeTimers()
})
afterEach(() => {
    vi.useRealTimers()
})

test('starts idle, loads on start', async () => {
    const p = createPlayer(load, seed7, () => {})
    expect(p.state().status).toBe('idle')
    await p.start()
    expect(p.state().status).toBe('ready')
    expect(p.state().runner?.n).toBe(0)
    p.dispose()
})

test('a failed load shows an error and keeps the static state', async () => {
    const p = createPlayer(
        () => Promise.reject(new Error('offline')),
        seed7,
        () => {}
    )
    await p.start()
    expect(p.state().status).toBe('error')
    expect(p.state().error).toMatch(/offline|could not load/)
    p.dispose()
})

test('play advances speed steps per tick and stops at the end', async () => {
    const p = createPlayer(load, seed7, () => {})
    await p.start()
    p.setSpeed(4)
    p.play()
    vi.advanceTimersByTime(TICK_MS)
    expect(p.state().runner!.n).toBe(4)
    vi.advanceTimersByTime(TICK_MS * 2)
    expect(p.state().runner!.n).toBe(12)
    p.setSpeed(16)
    vi.advanceTimersByTime(TICK_MS * 40)
    expect(p.state().runner!.finished).toBe(true)
    expect(p.state().playing).toBe(false)
    p.dispose()
})

test('step and back', async () => {
    const p = createPlayer(load, seed7, () => {})
    await p.start()
    p.step()
    p.step()
    p.step()
    expect(p.state().runner!.n).toBe(3)
    p.back()
    expect(p.state().runner!.n).toBe(2)
    p.goTo(0)
    p.back()
    expect(p.state().runner!.n).toBe(0)
    p.dispose()
})

test('dispose stops the timer and frees the session', async () => {
    const p = createPlayer(load, seed7, () => {})
    await p.start()
    const free = vi.spyOn(p.state().runner!, 'free')
    p.play()
    p.dispose()
    expect(free).toHaveBeenCalledOnce()
    expect(vi.getTimerCount()).toBe(0)
})

test('apply keeps the position under the new scenario', async () => {
    const p = createPlayer(load, seed7, () => {})
    await p.start()
    p.goTo(30)
    p.apply({ ...seed7, run: { seed: 7, ops: 50 } })
    expect(p.state().runner!.scenario.run.ops).toBe(50)
    expect(p.state().runner!.n).toBe(30)
    p.dispose()
})

test('feed cap', async () => {
    const p = createPlayer(load, seed7, () => {})
    await p.start()
    p.goTo(249)
    const events = lastEvents(p.state().runner!.steps, 200)
    expect(events).toHaveLength(200)
    expect(events.at(-1)!.event.kind).toBe('finished')
    p.dispose()
})

test('an engine panic becomes an error, not an exception', async () => {
    const broken = {
        schema_version: () => 1,
        SimSession: class {
            step(): string {
                throw new Error('unreachable')
            }
            step_n(): string {
                throw new Error('unreachable')
            }
            run_until(): string {
                throw new Error('unreachable')
            }
            snapshot(): string {
                return '{}'
            }
            free() {}
        },
    }
    const p = createPlayer(
        () => Promise.resolve(broken),
        seed7,
        () => {}
    )
    await p.start()
    p.setSpeed(4)
    p.play()
    expect(() => vi.advanceTimersByTime(TICK_MS)).not.toThrow()
    expect(p.state().status).toBe('error')
    expect(p.state().error).toMatch(/engine stopped/)
    expect(p.state().playing).toBe(false)
    expect(vi.getTimerCount()).toBe(0)
    p.dispose()
})

test('reset after an engine error starts a fresh run', async () => {
    let calls = 0
    const flaky = {
        schema_version: () => 1,
        SimSession: class {
            private inner: ReturnType<typeof nodeSim>['SimSession']['prototype']
            constructor(json: string) {
                this.inner = new (nodeSim().SimSession)(json)
            }
            step() {
                return this.inner.step()
            }
            step_n(n: number): string {
                if (calls++ === 0) throw new Error('unreachable')
                return this.inner.step_n(n)
            }
            run_until(stop: string, budget: number) {
                return this.inner.run_until(stop, budget)
            }
            snapshot() {
                return this.inner.snapshot()
            }
            free() {
                this.inner.free()
            }
        },
    }
    const p = createPlayer(
        () => Promise.resolve(flaky),
        seed7,
        () => {}
    )
    await p.start()
    p.step()
    expect(p.state().status).toBe('error')
    p.reset(seed7)
    expect(p.state().status).toBe('ready')
    p.step()
    expect(p.state().runner!.n).toBe(1)
    p.dispose()
})

test('after a failed load, reset (or Start) loads again', async () => {
    let fail = true
    const p = createPlayer(
        () => (fail ? Promise.reject(new Error('offline')) : load()),
        seed7,
        () => {}
    )
    await p.start()
    expect(p.state().status).toBe('error')
    fail = false
    await p.reset(seed7)
    expect(p.state().status).toBe('ready')
    p.step()
    expect(p.state().runner!.n).toBe(1)
    p.dispose()
})

test('a scenario the engine rejects becomes an error, and dispose stays quiet', async () => {
    const bad = { ...seed7, run: { seed: 1e20 } }
    const p = createPlayer(load, seed7, () => {})
    await p.start()
    p.goTo(10)
    expect(() => p.apply(bad)).not.toThrow()
    expect(p.state().status).toBe('error')
    expect(() => p.reset(bad)).not.toThrow()
    expect(p.state().status).toBe('error')
    expect(() => p.dispose()).not.toThrow()
})
