import { useState } from 'react'
import { cn } from '~/lib/utils'
import { WIDGET_MIN_HEIGHTS } from '~/widgets/registry'
import {
    duration,
    endSummary,
    FAULT_LABELS,
    hitStepCap,
    shortKey,
} from '~/widgets/sim/describe'
import { withAction, withForcedFault } from '~/widgets/sim/scenario'
import {
    actionsEnabled,
    cliCommand,
    DEFAULT_SETTINGS,
    type FaultRates,
    type Latency,
    MAX_OPS,
    scenarioFile,
    type Settings,
    settingsToScenario,
} from '~/widgets/sim/settings'
import type { FaultName, InflightView } from '~/widgets/sim/types'
import { usePlayer } from '~/widgets/sim/usePlayer'
import EventFeed from '~/widgets/sim/views/EventFeed'
import InvariantList from '~/widgets/sim/views/InvariantList'
import LogView from '~/widgets/sim/views/LogView'
import OwnersView from '~/widgets/sim/views/OwnersView'
import Transport from '~/widgets/sim/views/Transport'
import WidgetFrame from '~/widgets/WidgetFrame'

const PAUSE_US = 20_000_000

const LATENCIES: { value: Latency; label: string }[] = [
    { value: 's3-standard', label: 'S3 Standard' },
    { value: 's3-express', label: 'S3 Express' },
    { value: 'seaweedfs-local', label: 'SeaweedFS (local)' },
]

const FAULT_SLIDERS: { key: keyof FaultRates; label: string }[] = [
    { key: 'put_lands_but_ambiguous', label: 'Put lands, reports ambiguous' },
    { key: 'put_ambiguous_not_landed', label: "Put ambiguous, doesn't land" },
    { key: 'transient', label: 'Transient error' },
    { key: 'stall', label: 'Stall past the deadline' },
    { key: 'corrupt_checkpoint', label: 'Checkpoint stored damaged' },
]

const FORCEABLE: Record<InflightView['op'], FaultName[]> = {
    put: ['lands_but_ambiguous', 'ambiguous_not_landed', 'transient', 'stall'],
    get: ['transient', 'stall'],
    list: ['transient', 'stall'],
}

const button =
    'border border-input bg-background/60 px-2.5 py-1 text-xs transition-[color,border-color] hover:border-neon/70 disabled:opacity-40 disabled:hover:border-input'

/**
 * The real engine with the reader's settings: seed, latency profile, fault
 * and crash rates, zombie mode; crash or pause an owner, or force the fault
 * of a request in flight, at any step. Every run is a scenario file that
 * `cambiumdb-sim replay --scenario` reproduces ("Copy scenario"). Before
 * Start it shows the default settings and an empty run.
 */
export default function SimSandbox() {
    const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS)
    const player = usePlayer(settingsToScenario(DEFAULT_SETTINGS))
    const [copied, setCopied] = useState(false)
    const { status, error, runner, playing, speed } = player.state()
    const snapshot = status === 'ready' ? runner?.snapshot() : undefined
    const n = runner?.n ?? 0
    const capped = hitStepCap(runner?.steps.at(-1))
    const scenario = runner?.scenario ?? settingsToScenario(settings)
    const canAct = actionsEnabled(status, snapshot)

    const change = (next: Settings) => {
        setSettings(next)
        setCopied(false)
        void player.reset(settingsToScenario(next))
    }
    const rate = (key: keyof FaultRates, v: number) =>
        change({
            ...settings,
            fault_rates: { ...settings.fault_rates, [key]: v },
        })

    const copy = async () => {
        try {
            await navigator.clipboard.writeText(scenarioFile(scenario))
            setCopied(true)
        } catch {
            setCopied(false)
        }
    }

    return (
        <WidgetFrame
            name="sim-sandbox"
            minHeight={WIDGET_MIN_HEIGHTS['sim-sandbox']}
        >
            <fieldset className="m-0 grid gap-x-6 gap-y-3 border-0 p-0 text-xs sm:grid-cols-2">
                <legend className="mb-3 text-xs tracking-[0.04em] text-muted-foreground">
                    Settings (changing one restarts the run)
                </legend>
                <label className="flex items-center justify-between gap-3">
                    Seed
                    <input
                        type="number"
                        min={0}
                        value={settings.seed}
                        onChange={e =>
                            change({
                                ...settings,
                                seed: e.target.valueAsNumber,
                            })
                        }
                        className="w-28 border border-input bg-background/60 px-2 py-1"
                    />
                </label>
                <label className="flex items-center justify-between gap-3">
                    Storage
                    <select
                        value={settings.latency}
                        onChange={e =>
                            change({
                                ...settings,
                                latency: e.target.value as Latency,
                            })
                        }
                        className="w-44 border border-input bg-background px-2 py-1"
                    >
                        {LATENCIES.map(l => (
                            <option key={l.value} value={l.value}>
                                {l.label}
                            </option>
                        ))}
                    </select>
                </label>
                <label className="flex items-center justify-between gap-3">
                    Client ops
                    <input
                        type="number"
                        min={1}
                        max={MAX_OPS}
                        value={settings.ops}
                        onChange={e =>
                            change({ ...settings, ops: e.target.valueAsNumber })
                        }
                        className="w-28 border border-input bg-background/60 px-2 py-1"
                    />
                </label>
                <label className="flex items-center justify-between gap-3">
                    Second owner (zombie) from the start
                    <input
                        type="checkbox"
                        checked={settings.zombie}
                        onChange={e =>
                            change({ ...settings, zombie: e.target.checked })
                        }
                        className="accent-[var(--neon)]"
                    />
                </label>
                <Slider
                    label="Owner crash, per step"
                    value={settings.crash_rate}
                    max={0.05}
                    step={0.001}
                    onChange={v => change({ ...settings, crash_rate: v })}
                />
                <Slider
                    label="Owner pause, per step"
                    value={settings.pause_rate}
                    max={0.1}
                    step={0.005}
                    onChange={v => change({ ...settings, pause_rate: v })}
                />
                {FAULT_SLIDERS.map(f => (
                    <Slider
                        key={f.key}
                        label={f.label}
                        value={settings.fault_rates[f.key]}
                        max={0.25}
                        step={0.002}
                        onChange={v => rate(f.key, v)}
                    />
                ))}
            </fieldset>

            <div className="mt-4 border-t pt-4">
                <Transport
                    status={status}
                    error={error}
                    atStart={n === 0}
                    atEnd={!!runner?.finished}
                    playing={playing}
                    speed={speed}
                    onStart={() =>
                        void (status === 'error'
                            ? player.reset(settingsToScenario(settings))
                            : player.start())
                    }
                    startLabel={
                        status === 'error' && runner
                            ? 'Reset'
                            : 'Start the simulator'
                    }
                    onBack={player.back}
                    onNext={player.step}
                    onPlay={player.play}
                    onPause={player.pause}
                    onSpeed={player.setSpeed}
                    position={
                        snapshot
                            ? `step ${n} · ${duration(snapshot.now_us)}`
                            : undefined
                    }
                />
            </div>

            <div className="mt-4 flex flex-col gap-4">
                <LogView snapshot={snapshot} />
                <OwnersView snapshot={snapshot} diagram />

                <div className="flex flex-wrap gap-2" aria-label="Actions">
                    {(snapshot?.owners ?? [])
                        .filter(o => o.status.state === 'live')
                        .map(o => (
                            <span key={o.owner} className="flex gap-2">
                                <button
                                    type="button"
                                    className={button}
                                    disabled={!canAct}
                                    onClick={() =>
                                        player.apply(
                                            withAction(
                                                scenario,
                                                snapshot!.sim_step,
                                                { crash: { owner: o.owner } }
                                            )
                                        )
                                    }
                                >
                                    Crash owner {o.owner}
                                </button>
                                <button
                                    type="button"
                                    className={button}
                                    disabled={!canAct}
                                    onClick={() =>
                                        player.apply(
                                            withAction(
                                                scenario,
                                                snapshot!.sim_step,
                                                {
                                                    pause: {
                                                        owner: o.owner,
                                                        for_us: PAUSE_US,
                                                    },
                                                }
                                            )
                                        )
                                    }
                                >
                                    Pause owner {o.owner} for 20 s
                                </button>
                            </span>
                        ))}
                </div>

                {snapshot && snapshot.inflight.some(r => !r.stale) && (
                    <div>
                        <p className="m-0 mb-1 text-xs text-muted-foreground">
                            Requests in flight: force how one ends
                        </p>
                        <ul className="m-0 flex list-none flex-col gap-1 p-0 text-xs">
                            {snapshot.inflight
                                .filter(r => !r.stale)
                                .slice(0, 8)
                                .map(r => (
                                    <li
                                        key={`${r.owner}-${r.req}`}
                                        className="flex flex-wrap items-center gap-2"
                                    >
                                        <span className="w-48">
                                            owner {r.owner} {r.op}{' '}
                                            {shortKey(r.key)}
                                        </span>
                                        <select
                                            aria-label={`Force how owner ${r.owner}'s ${r.op} of ${shortKey(r.key)} ends`}
                                            disabled={r.forced}
                                            value=""
                                            onChange={e =>
                                                player.apply(
                                                    withForcedFault(
                                                        scenario,
                                                        r.owner,
                                                        r.req,
                                                        e.target
                                                            .value as FaultName
                                                    )
                                                )
                                            }
                                            className="border border-input bg-background px-1 py-0.5"
                                        >
                                            <option value="" disabled>
                                                {r.forced ? 'forced' : 'force…'}
                                            </option>
                                            {FORCEABLE[r.op].map(f => (
                                                <option key={f} value={f}>
                                                    {FAULT_LABELS[f]}
                                                </option>
                                            ))}
                                        </select>
                                    </li>
                                ))}
                        </ul>
                    </div>
                )}

                {runner?.finished && snapshot && (
                    <p
                        className={cn(
                            'm-0 text-sm',
                            capped || snapshot.invariants.end.state !== 'ok'
                                ? 'text-amber-300'
                                : 'text-neon-2'
                        )}
                    >
                        {endSummary(snapshot, runner.steps.at(-1))}
                    </p>
                )}

                <div>
                    <p className="m-0 mb-2 text-xs text-muted-foreground">
                        The ten invariants
                    </p>
                    <InvariantList snapshot={snapshot} capped={capped} />
                </div>

                <details>
                    <summary className="cursor-pointer text-sm">
                        Every event so far
                    </summary>
                    <div className="mt-2">
                        <EventFeed steps={runner?.steps ?? []} />
                    </div>
                </details>

                <details>
                    <summary className="cursor-pointer text-sm">
                        Replay this run from the command line
                    </summary>
                    <div className="mt-2 flex flex-col gap-2 text-xs">
                        <p className="m-0">
                            Save this as <code>scenario.json</code> in a
                            cambiumdb checkout at <code>wasm-v0.1.0</code> and
                            run <code>{cliCommand()}</code>. Crashes, pauses and
                            forced faults you added are in it.
                        </p>
                        <button
                            type="button"
                            className={cn(button, 'w-fit')}
                            onClick={() => void copy()}
                        >
                            {copied ? 'Copied' : 'Copy scenario'}
                        </button>
                        <pre className="m-0 max-h-48 overflow-auto bg-background/60 p-2">
                            {scenarioFile(scenario)}
                        </pre>
                    </div>
                </details>
            </div>
        </WidgetFrame>
    )
}

function Slider({
    label,
    value,
    max,
    step,
    onChange,
}: {
    label: string
    value: number
    max: number
    step: number
    onChange: (v: number) => void
}) {
    return (
        <label className="flex flex-col gap-1">
            <span className="flex justify-between gap-3">
                {label}
                <span className="text-muted-foreground tabular-nums">
                    {(value * 100).toFixed(1)}%
                </span>
            </span>
            <input
                type="range"
                min={0}
                max={max}
                step={step}
                value={value}
                onChange={e => onChange(e.target.valueAsNumber)}
                className="accent-[var(--neon)]"
            />
        </label>
    )
}
