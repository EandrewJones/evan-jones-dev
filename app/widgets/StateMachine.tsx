import { useState } from 'react'
import { cn } from '~/lib/utils'
import { WIDGET_MIN_HEIGHTS } from '~/widgets/registry'
import StateMachineDiagram, {
    type Selection,
} from '~/widgets/state-machine/StateMachineDiagram'
import {
    STATES,
    TRANSITIONS,
    WALKTHROUGHS,
} from '~/widgets/state-machine/model'
import WidgetFrame from '~/widgets/WidgetFrame'

const stateName = (id: string) =>
    id === '*' ? 'any state' : (STATES.find(s => s.id === id)?.name ?? id)

const chip =
    'border border-input bg-background/60 px-2 py-0.5 text-xs transition-[color,border-color] hover:border-neon/70'

/**
 * The owner's state machine (cambiumdb wasm-v0.1.0): select a state or a
 * transition to see what it does, or step through a walkthrough. The first
 * render selects S1 and shows the first walkthrough's first step.
 */
export default function StateMachine() {
    const [selected, setSelected] = useState<Selection>('S1')
    const [walk, setWalk] = useState(0)
    const [step, setStep] = useState(0)
    const steps = WALKTHROUGHS[walk].steps

    const goStep = (i: number) => {
        setStep(i)
        setSelected(steps[i].t)
    }

    return (
        <WidgetFrame
            name="state-machine"
            minHeight={WIDGET_MIN_HEIGHTS['state-machine']}
        >
            <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
                <StateMachineDiagram
                    selected={selected}
                    onSelect={setSelected}
                    className="min-w-[720px] sm:min-w-0"
                />
            </div>
            <ul className="my-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                <Legend box="border-muted-foreground bg-card">Recovery</Legend>
                <Legend box="border-neon-2 bg-neon-2/10">Serving</Legend>
                <Legend box="border-amber-300 bg-amber-300/10">
                    Slot resolution
                </Legend>
                <Legend box="border-destructive bg-destructive/10">
                    Terminal
                </Legend>
            </ul>

            <Detail selected={selected} onSelect={setSelected} />

            <div className="mt-4 border-t pt-4">
                <p className="mb-2 text-xs tracking-[0.04em] text-muted-foreground">
                    Step through a walkthrough
                </p>
                <div
                    role="group"
                    aria-label="Walkthroughs"
                    className="mb-3 flex flex-wrap gap-2"
                >
                    {WALKTHROUGHS.map((w, i) => (
                        <button
                            key={w.name}
                            type="button"
                            aria-pressed={i === walk}
                            onClick={() => {
                                setWalk(i)
                                setStep(0)
                                setSelected(w.steps[0].t)
                            }}
                            className={cn(
                                'border px-3 py-1.5 text-left text-sm transition-[color,background-color,border-color]',
                                i === walk
                                    ? 'border-neon bg-neon/15 text-neon-core'
                                    : 'border-input bg-background/60 hover:border-neon/70'
                            )}
                        >
                            {w.name}
                        </button>
                    ))}
                </div>
                <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3">
                    <button
                        type="button"
                        aria-label="Previous step"
                        disabled={step === 0}
                        onClick={() => goStep(step - 1)}
                        className="size-10 border border-input bg-background/60 disabled:opacity-40"
                    >
                        ←
                    </button>
                    <p aria-live="polite" className="m-0 text-sm">
                        <span className="mr-2 text-xs text-neon">
                            {step + 1}/{steps.length} · {steps[step].t}
                        </span>
                        {steps[step].text}
                    </p>
                    <button
                        type="button"
                        aria-label="Next step"
                        disabled={step === steps.length - 1}
                        onClick={() => goStep(step + 1)}
                        className="size-10 border border-input bg-background/60 disabled:opacity-40"
                    >
                        →
                    </button>
                </div>
            </div>

            <details className="mt-4 border-t pt-4">
                <summary className="cursor-pointer text-sm">
                    All 26 transitions, as a table
                </summary>
                <div className="mt-3 overflow-x-auto">
                    <table className="w-full text-left text-xs">
                        <thead className="text-muted-foreground">
                            <tr>
                                <th className="p-2">T</th>
                                <th className="p-2">From → to</th>
                                <th className="p-2">When</th>
                                <th className="p-2">What the owner does</th>
                            </tr>
                        </thead>
                        <tbody>
                            {TRANSITIONS.map(t => (
                                <tr key={t.id} className="border-t align-top">
                                    <td className="p-2">
                                        <button
                                            type="button"
                                            className={chip}
                                            onClick={() => setSelected(t.id)}
                                        >
                                            {t.id}
                                        </button>
                                    </td>
                                    <td className="p-2 whitespace-nowrap">
                                        {stateName(t.from)} → {stateName(t.to)}
                                    </td>
                                    <td className="p-2">{t.trigger}</td>
                                    <td className="p-2">{t.action}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </details>
        </WidgetFrame>
    )
}

function Legend({ box, children }: { box: string; children: string }) {
    return (
        <li className="flex items-center gap-1.5">
            <span className={cn('inline-block size-3 border', box)} />
            {children}
        </li>
    )
}

/** The panel for the current selection. */
function Detail({
    selected,
    onSelect,
}: {
    selected: Selection
    onSelect: (id: Selection) => void
}) {
    const state = STATES.find(s => s.id === selected)
    const t = TRANSITIONS.find(x => x.id === selected)
    return (
        <div
            aria-live="polite"
            className="min-h-[13rem] border p-4 sm:min-h-[10rem]"
        >
            {state && (
                <>
                    <p className="m-0 text-xs text-muted-foreground">
                        State {state.id}
                    </p>
                    <h3 className="m-0 mb-2 text-base">{state.name}</h3>
                    <p className="m-0 mb-2 text-sm">{state.text}</p>
                    <pre className="m-0 mb-2 bg-background/60 p-2 text-xs whitespace-pre-wrap">
                        Sends: {state.sends}
                    </pre>
                    <Links
                        label="Entered by"
                        ids={TRANSITIONS.filter(
                            x => x.to === state.id && x.from !== state.id
                        ).map(x => x.id)}
                        onSelect={onSelect}
                    />
                    <Links
                        label="Leaves by"
                        ids={TRANSITIONS.filter(x => x.from === state.id).map(
                            x => x.id
                        )}
                        onSelect={onSelect}
                    />
                </>
            )}
            {t && (
                <>
                    <p className="m-0 text-xs text-muted-foreground">
                        Transition {t.id}
                    </p>
                    <h3 className="m-0 mb-2 text-base">
                        {stateName(t.from)} → {stateName(t.to)}
                    </h3>
                    <p className="m-0 mb-2 text-sm">When: {t.trigger}</p>
                    <p className="m-0 mb-2 text-sm">Does: {t.action}</p>
                    <Links
                        label="States"
                        ids={[t.from, t.to].filter(
                            (x, i, a) => x !== '*' && a.indexOf(x) === i
                        )}
                        onSelect={onSelect}
                    />
                </>
            )}
        </div>
    )
}

function Links({
    label,
    ids,
    onSelect,
}: {
    label: string
    ids: string[]
    onSelect: (id: Selection) => void
}) {
    if (!ids.length) return null
    return (
        <div className="mt-1 flex flex-wrap items-center gap-1.5">
            <span className="mr-1 text-xs text-muted-foreground">{label}</span>
            {ids.map(id => (
                <button
                    key={id}
                    type="button"
                    className={chip}
                    onClick={() => onSelect(id as Selection)}
                >
                    {id}
                </button>
            ))}
        </div>
    )
}
