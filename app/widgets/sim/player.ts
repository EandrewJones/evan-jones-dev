import type { SimModule } from '~/widgets/sim/load'
import { SimRunner } from '~/widgets/sim/runner'
import type { Scenario } from '~/widgets/sim/scenario'

/** Play advances `speed` steps every tick. */
export const TICK_MS = 250
export const SPEEDS = [1, 4, 16] as const
export type Speed = (typeof SPEEDS)[number]

export type PlayerState = {
    status: 'idle' | 'loading' | 'ready' | 'error'
    error?: string
    runner?: SimRunner
    playing: boolean
    speed: Speed
}

/**
 * The framework-free controller behind the simulator widgets: loads the
 * engine on `start()`, steps, goes back, plays on a timer, and swaps in a
 * changed scenario at the same position. `onChange` fires after every
 * change; read `state()` then. `usePlayer` is the React hook over it.
 */
export function createPlayer(
    load: () => Promise<SimModule>,
    scenario: Scenario,
    onChange: () => void
) {
    let st: PlayerState = { status: 'idle', playing: false, speed: 1 }
    let timer: ReturnType<typeof setInterval> | undefined
    let mod: SimModule | undefined
    // Bumped by dispose(), so a load that finishes afterwards is dropped.
    let generation = 0

    const set = (patch: Partial<PlayerState>) => {
        st = { ...st, ...patch }
        onChange()
    }

    const stopTimer = () => {
        if (timer !== undefined) clearInterval(timer)
        timer = undefined
    }

    const fail = (what: string) => {
        stopTimer()
        set({ status: 'error', playing: false, error: what })
    }

    const goTo = (n: number) => {
        const r = st.runner
        if (!r || st.status !== 'ready') return
        try {
            r.goTo(n)
        } catch {
            // A panic inside the engine (wasm `unreachable`): the session is
            // unusable, so stop here and say so.
            fail(
                `The engine stopped with an internal error near step ${r.n + 1}. Reset to try again.`
            )
            return
        }
        if (r.finished && st.playing) {
            stopTimer()
            set({ playing: false })
        } else {
            set({})
        }
    }

    return {
        state: () => st,

        async start(): Promise<void> {
            if (st.status === 'loading' || st.status === 'ready') return
            const gen = generation
            set({ status: 'loading', error: undefined })
            try {
                const loaded = await load()
                if (gen !== generation) return
                mod = loaded
                set({
                    status: 'ready',
                    runner: new SimRunner(loaded, scenario),
                })
            } catch (e) {
                if (gen !== generation) return
                set({
                    status: 'error',
                    error:
                        e instanceof Error
                            ? e.message
                            : 'The simulator could not load.',
                })
            }
        },

        goTo,
        step: () => st.runner && goTo(st.runner.n + 1),
        back: () => st.runner && goTo(Math.max(0, st.runner.n - 1)),

        play() {
            if (!st.runner || st.runner.finished || st.playing) return
            set({ playing: true })
            timer = setInterval(() => {
                if (st.runner) goTo(st.runner.n + st.speed)
            }, TICK_MS)
        },

        pause() {
            stopTimer()
            if (st.playing) set({ playing: false })
        },

        setSpeed(speed: Speed) {
            set({ speed })
        },

        /** Swaps in `next` (an added action, say) at the same position. */
        apply(next: Scenario) {
            if (!st.runner || st.status !== 'ready') return
            try {
                const runner = st.runner.withScenario(next)
                scenario = next
                set({ runner })
            } catch {
                fail(
                    'The engine could not run that change. Reset to try again.'
                )
            }
        },

        /**
         * Restarts from step 0 with `next` (changed settings, or Reset after
         * an engine error).
         */
        async reset(next: Scenario): Promise<void> {
            scenario = next
            stopTimer()
            if (!mod) {
                // Never loaded (or the load failed): loading is the reset.
                if (st.status === 'error') st = { ...st, status: 'idle' }
                if (st.status === 'idle') return this.start()
                return
            }
            let runner: SimRunner
            try {
                runner = new SimRunner(mod, next)
            } catch {
                fail('The engine could not run these settings.')
                return
            }
            st.runner?.free()
            set({ status: 'ready', error: undefined, playing: false, runner })
        },

        /**
         * Stops the timer and frees the session, back to idle without
         * notifying (the widget is unmounting). `start()` works again after,
         * which StrictMode's unmount-remount needs.
         */
        dispose() {
            generation++
            stopTimer()
            st.runner?.free()
            st = { status: 'idle', playing: false, speed: st.speed }
        },
    }
}

export type Player = ReturnType<typeof createPlayer>
