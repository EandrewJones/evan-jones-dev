import { type ComponentType, lazy, type LazyExoticComponent } from 'react'
import type { WidgetName } from '~/widgets/names'

export type WidgetProps = { props: Record<string, string> }

/**
 * Every widget a post can embed with `::widget{name="..."}`. Each is its own
 * chunk, loaded only on posts that use it. Prerendering waits for the chunk,
 * so the static HTML holds the widget's first render; on hydration React
 * keeps that HTML until the chunk arrives.
 */
export const WIDGETS: Record<
    WidgetName,
    LazyExoticComponent<ComponentType<WidgetProps>>
> = {
    'slot-rule': lazy(() => import('./SlotRule')),
    'state-machine': lazy(() => import('./StateMachine')),
    'sim-replay': lazy(() => import('./SimReplay')),
    'sim-sandbox': lazy(() => import('./SimSandbox')),
}

/**
 * Height each widget reserves, as Tailwind `min-h-*` classes (they may differ
 * by breakpoint), so the loading fallback (client-side navigation, before
 * the chunk arrives) is the size of the widget. Measure at 375px and 1280px.
 */
export const WIDGET_MIN_HEIGHTS: Record<WidgetName, string> = {
    'slot-rule': 'min-h-[36rem] sm:min-h-[22rem]',
    'state-machine': 'min-h-[83rem] sm:min-h-[60rem]',
    'sim-replay': 'min-h-[48rem] sm:min-h-[48.5rem]',
    'sim-sandbox': 'min-h-[114.5rem] sm:min-h-[84rem]',
}
