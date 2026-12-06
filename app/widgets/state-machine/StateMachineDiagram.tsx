import { useId } from 'react'
import { cn } from '~/lib/utils'
import {
    type State,
    type StateGroup,
    type StateId,
    STATES,
    type Transition,
    type TransitionId,
    TRANSITIONS,
} from '~/widgets/state-machine/model'

const W = 170
const H = 56
const BAND = { x: 30, y: 575, w: 1160, h: 46 }

const BY_ID = new Map(STATES.map(s => [s.id, s]))

const GROUP_CLASSES: Record<StateGroup, { box: string; text: string }> = {
    recovery: {
        box: 'fill-card stroke-muted-foreground',
        text: 'fill-foreground',
    },
    serving: { box: 'fill-neon-2/10 stroke-neon-2', text: 'fill-neon-2' },
    resolution: {
        box: 'fill-amber-300/10 stroke-amber-300',
        text: 'fill-amber-300',
    },
    terminal: {
        box: 'fill-destructive/10 stroke-destructive',
        text: 'fill-destructive',
    },
}

export type Selection = StateId | TransitionId

/** Where a line from a state's centre towards (px, py) leaves its box. */
function border(s: State, px: number, py: number): [number, number] {
    if (s.id === 'S11') return [px, BAND.y]
    const dx = px - s.x
    const dy = py - s.y
    if (!dx && !dy) return [s.x, s.y]
    const t = Math.min(
        dx ? W / 2 / Math.abs(dx) : Infinity,
        dy ? H / 2 / Math.abs(dy) : Infinity
    )
    return [s.x + dx * t, s.y + dy * t]
}

/** An edge's SVG path (null for the band-only T24) and label position. */
export function edgeGeometry(t: Transition): {
    d: string | null
    lx: number
    ly: number
} {
    const shape = t.shape
    if (shape.kind === 'band') {
        return { d: null, lx: shape.label[0], ly: shape.label[1] }
    }
    if (shape.kind === 'path') {
        return {
            d: 'M' + shape.points.map(p => p.join(',')).join(' L'),
            lx: shape.label[0],
            ly: shape.label[1],
        }
    }
    const a = BY_ID.get(t.from as StateId)!
    const b = BY_ID.get(t.to)!
    if (shape.kind === 'loop') {
        const top = shape.side === 'top'
        const yb = top ? a.y - H / 2 : a.y + H / 2
        const s = top ? -1 : 1
        return {
            d: `M${a.x - 28},${yb} C${a.x - 52},${yb + s * 62} ${a.x + 52},${yb + s * 62} ${a.x + 28},${yb}`,
            lx: a.x,
            ly: yb + s * 47,
        }
    }
    const mx = (a.x + b.x) / 2
    const my = (a.y + b.y) / 2
    let cx = mx
    let cy = my
    if (shape.kind === 'curve') {
        const dx = b.x - a.x
        const dy = b.y - a.y
        const len = Math.hypot(dx, dy)
        cx = mx - (dy / len) * shape.c
        cy = my + (dx / len) * shape.c
    }
    const p0 = border(a, cx, cy)
    const p2 = border(b, cx, cy)
    const k = shape.kind === 'curve' ? (shape.t ?? 0.5) : 0.5
    const bez = (i: 0 | 1) =>
        (1 - k) * (1 - k) * p0[i] +
        2 * (1 - k) * k * (i ? cy : cx) +
        k * k * p2[i]
    return {
        d: `M${p0.join(',')} Q${cx},${cy} ${p2.join(',')}`,
        lx: bez(0),
        ly: bez(1),
    }
}

/** What a selection highlights: the edges and states it touches. */
function hot(selected: Selection | undefined) {
    const edges = new Set<TransitionId>()
    const nodes = new Set<StateId>()
    if (!selected) return { edges, nodes }
    if (selected.startsWith('T')) {
        const t = TRANSITIONS.find(x => x.id === selected)
        if (t) {
            edges.add(t.id)
            nodes.add(t.to)
            if (t.from !== '*') nodes.add(t.from)
        }
    } else {
        nodes.add(selected as StateId)
        for (const t of TRANSITIONS) {
            if (t.from === selected || t.to === selected) edges.add(t.id)
        }
    }
    return { edges, nodes }
}

function activate(handler: () => void) {
    return {
        onClick: handler,
        onKeyDown: (e: React.KeyboardEvent) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault()
                handler()
            }
        },
    }
}

/**
 * The owner's state machine as one inline SVG. With `onSelect`, states and
 * transition labels are buttons; `selected` dims everything it doesn't
 * touch. `lit` marks states an engine run is in (live view). `compact`
 * drops the transition labels.
 */
export default function StateMachineDiagram({
    selected,
    lit = [],
    onSelect,
    compact = false,
    className,
}: {
    selected?: Selection
    lit?: StateId[]
    onSelect?: (id: Selection) => void
    compact?: boolean
    className?: string
}) {
    const markerId = useId()
    const hotMarkerId = useId()
    const { edges, nodes } = hot(selected)
    const focus = selected !== undefined
    const litSet = new Set(lit)
    const dim = 'opacity-35'

    return (
        <svg
            viewBox="0 0 1210 640"
            role={onSelect ? 'group' : 'img'}
            aria-label="The owner's state machine: recovery states across the top, serving states across the middle, slot resolution on the right, Closed along the bottom."
            className={cn('block h-auto w-full select-none', className)}
        >
            <defs>
                {[
                    [markerId, 'fill-muted-foreground'],
                    [hotMarkerId, 'fill-neon'],
                ].map(([id, fill]) => (
                    <marker
                        key={id}
                        id={id}
                        viewBox="0 0 10 10"
                        refX="9"
                        refY="5"
                        markerWidth="7"
                        markerHeight="7"
                        orient="auto-start-reverse"
                    >
                        <path d="M0,0 L10,5 L0,10 z" className={fill} />
                    </marker>
                ))}
            </defs>
            <g>
                {TRANSITIONS.map(t => {
                    const { d } = edgeGeometry(t)
                    if (!d) return null
                    const isHot = edges.has(t.id)
                    return (
                        <path
                            key={t.id}
                            d={d}
                            fill="none"
                            markerEnd={`url(#${isHot ? hotMarkerId : markerId})`}
                            className={cn(
                                isHot
                                    ? 'stroke-neon stroke-[2.4]'
                                    : 'stroke-muted-foreground stroke-[1.4]',
                                focus && !isHot && dim
                            )}
                        />
                    )
                })}
            </g>
            <g>
                {STATES.map(s => {
                    const c = GROUP_CLASSES[s.group]
                    const isLit = litSet.has(s.id)
                    const isSel = selected === s.id
                    const band = s.id === 'S11'
                    const props = onSelect
                        ? {
                              tabIndex: 0,
                              role: 'button',
                              'aria-label': `${s.id} ${s.name}`,
                              'aria-pressed': isSel,
                              className: cn(
                                  'cursor-pointer outline-none [&:focus-visible>rect]:stroke-[4]',
                                  focus && !nodes.has(s.id) && dim
                              ),
                              ...activate(() => onSelect(s.id)),
                          }
                        : {
                              className: cn(focus && !nodes.has(s.id) && dim),
                          }
                    return (
                        <g key={s.id} {...props}>
                            <rect
                                x={band ? BAND.x : s.x - W / 2}
                                y={band ? BAND.y : s.y - H / 2}
                                width={band ? BAND.w : W}
                                height={band ? BAND.h : H}
                                className={cn(
                                    c.box,
                                    isSel || isLit
                                        ? 'stroke-[3.5]'
                                        : 'stroke-[1.5]',
                                    isLit && 'fill-neon/25 stroke-neon'
                                )}
                            />
                            <text
                                x={s.x}
                                y={band ? s.y + 6 : s.y - 2}
                                textAnchor="middle"
                                className={cn(
                                    'text-[14px] font-medium',
                                    c.text
                                )}
                            >
                                {band
                                    ? 'S11 · Closed  (Fenced | Corrupt | StoragePermanent)'
                                    : s.name}
                            </text>
                            {!band && (
                                <text
                                    x={s.x}
                                    y={s.y + 16}
                                    textAnchor="middle"
                                    className={cn('text-[11px]', c.text)}
                                >
                                    {s.id}
                                </text>
                            )}
                        </g>
                    )
                })}
            </g>
            {!compact && (
                <g>
                    {TRANSITIONS.map(t => {
                        const { lx, ly } = edgeGeometry(t)
                        const isHot = edges.has(t.id)
                        const w = t.id.length > 2 ? 34 : 28
                        const props = onSelect
                            ? {
                                  tabIndex: 0,
                                  role: 'button',
                                  'aria-label': `${t.id}: ${t.trigger}`,
                                  'aria-pressed': selected === t.id,
                                  className: cn(
                                      'cursor-pointer outline-none [&:focus-visible>rect]:stroke-neon [&:focus-visible>rect]:stroke-2',
                                      focus && !isHot && dim
                                  ),
                                  ...activate(() => onSelect(t.id)),
                              }
                            : { className: cn(focus && !isHot && dim) }
                        return (
                            <g key={t.id} {...props}>
                                <rect
                                    x={lx - w / 2}
                                    y={ly - 10}
                                    width={w}
                                    height={20}
                                    rx={10}
                                    className={
                                        isHot
                                            ? 'fill-neon stroke-neon'
                                            : 'fill-card stroke-border'
                                    }
                                />
                                <text
                                    x={lx}
                                    y={ly + 4}
                                    textAnchor="middle"
                                    className={cn(
                                        'pointer-events-none text-[11px]',
                                        isHot
                                            ? 'fill-background'
                                            : 'fill-muted-foreground'
                                    )}
                                >
                                    {t.id}
                                </text>
                            </g>
                        )
                    })}
                </g>
            )}
        </svg>
    )
}
