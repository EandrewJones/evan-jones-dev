import type { ReactNode } from 'react'
import { prerenderToNodeStream } from 'react-dom/static'
import { expect, test, vi } from 'vitest'
import Markdown from '~/components/Markdown'

vi.mock('~/widgets/registry', () => ({
    WIDGET_MIN_HEIGHTS: { 'slot-rule': '1rem' },
    WIDGETS: {
        'slot-rule': () => <div data-testid="test-widget">widget</div>,
    },
}))

async function renderAll(node: ReactNode) {
    const { prelude } = await prerenderToNodeStream(node)
    let html = ''
    for await (const chunk of prelude) html += chunk
    return html
}

test('segments render in order with the widget between html', async () => {
    const html = await renderAll(
        <Markdown
            segments={[
                { type: 'html', html: '<p>Before</p>' },
                { type: 'widget', name: 'slot-rule', props: {} },
                { type: 'html', html: '<p>After</p>' },
            ]}
        />
    )
    expect(html.indexOf('Before')).toBeLessThan(
        html.indexOf('data-testid="test-widget"')
    )
    expect(html.indexOf('data-testid="test-widget"')).toBeLessThan(
        html.indexOf('After')
    )
})

test('html prop still renders as before', async () => {
    expect(await renderAll(<Markdown html="<p>x</p>" />)).toContain('<p>x</p>')
})
