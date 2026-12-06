// Widget names and captions, with no React imports, so the markdown pipeline
// (server-only) can validate `::widget{name="..."}` without loading widgets.

export const WIDGET_NAMES = [
    'slot-rule',
    'state-machine',
    'sim-replay',
    'sim-sandbox',
] as const

export type WidgetName = (typeof WIDGET_NAMES)[number]

export const WIDGET_CAPTIONS: Record<WidgetName, string> = {
    'slot-rule': 'Interactive: what the owner does after reading slot s back.',
    'state-machine':
        "Interactive: the owner's states and transitions. Select one to see what triggers it.",
    'sim-replay':
        'Interactive: a staged run of the real CambiumDB engine (v0.1), step by step.',
    'sim-sandbox':
        'Interactive: run the real CambiumDB engine (v0.1) with your own faults, crashes and pauses.',
}

export function isWidgetName(name: string): name is WidgetName {
    return (WIDGET_NAMES as readonly string[]).includes(name)
}
