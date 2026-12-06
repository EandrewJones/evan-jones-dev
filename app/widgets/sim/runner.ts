import type { Session, SimModule } from '~/widgets/sim/load'
import { type Scenario, toEngineJson } from '~/widgets/sim/scenario'
import type { Snapshot, Step } from '~/widgets/sim/types'

/**
 * One run of a scenario with its history. Going back rebuilds the run from
 * the scenario and replays it to the target step: the engine is
 * deterministic, so the same scenario always gives the same steps, and runs
 * are a few hundred steps, so a rebuild takes milliseconds.
 */
export class SimRunner {
    readonly scenario: Scenario
    /** Steps 1..n taken so far, in order. */
    readonly steps: Step[] = []
    finished = false

    private readonly mod: SimModule
    private session: Session
    private snap: Snapshot | undefined
    private freed = false

    constructor(mod: SimModule, scenario: Scenario) {
        this.mod = mod
        this.scenario = scenario
        this.session = new mod.SimSession(toEngineJson(scenario))
    }

    /** The current position: the number of steps taken. */
    get n(): number {
        return this.steps.length
    }

    snapshot(): Snapshot {
        this.snap ??= JSON.parse(this.session.snapshot()) as Snapshot
        return this.snap
    }

    /** Takes one step; `undefined` once the run is over. */
    next(): Step | undefined {
        if (this.finished) return undefined
        const text = this.session.step()
        this.snap = undefined
        if (text === undefined) {
            this.finished = true
            return undefined
        }
        const step = JSON.parse(text) as Step
        this.steps.push(step)
        return step
    }

    /** Moves to step `n` (clamped to the end of the run). */
    goTo(n: number): void {
        const target = Math.max(0, Math.floor(n))
        if (target < this.n) {
            this.session.free()
            this.session = new this.mod.SimSession(toEngineJson(this.scenario))
            this.steps.length = 0
            this.finished = false
        }
        if (target > this.n) {
            const taken = JSON.parse(
                this.session.step_n(target - this.n)
            ) as Step[]
            this.steps.push(...taken)
            if (this.n < target) this.finished = true
        }
        this.snap = undefined
    }

    /**
     * A runner for `scenario` at this runner's position, freeing this one.
     * Used after a crash, pause or forced fault is added to the scenario.
     */
    withScenario(scenario: Scenario): SimRunner {
        // Build the new run first: if the engine rejects the scenario, this
        // runner is still intact.
        const next = new SimRunner(this.mod, scenario)
        try {
            next.goTo(this.n)
        } catch (e) {
            next.free()
            throw e
        }
        this.free()
        return next
    }

    /** Releases the session; safe to call more than once. */
    free(): void {
        if (this.freed) return
        this.freed = true
        try {
            this.session.free()
        } catch {
            // A session that panicked may not free cleanly; drop it.
        }
    }
}
