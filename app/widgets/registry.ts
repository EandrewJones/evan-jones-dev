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
}

/**
 * Height each widget reserves, so the loading fallback (client-side
 * navigation, before the chunk arrives) is the size of the widget.
 */
export const WIDGET_MIN_HEIGHTS: Record<WidgetName, string> = {
    'slot-rule': '24rem',
}
