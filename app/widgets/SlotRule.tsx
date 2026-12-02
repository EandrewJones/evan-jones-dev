import WidgetFrame from '~/widgets/WidgetFrame'
import { WIDGET_MIN_HEIGHTS } from '~/widgets/registry'

export default function SlotRule() {
    return (
        <WidgetFrame
            name="slot-rule"
            minHeight={WIDGET_MIN_HEIGHTS['slot-rule']}
        >
            Slot rule
        </WidgetFrame>
    )
}
