import { expect, test } from 'vitest'
import { renderMarkdown } from '~/lib/markdown.server'

test('a widget directive splits the body into segments', async () => {
    const r = await renderMarkdown(
        'Before.\n\n::widget{name="slot-rule"}\n\nAfter.'
    )
    expect(r.segments.map(s => s.type)).toEqual(['html', 'widget', 'html'])
    expect(r.segments[1]).toEqual({
        type: 'widget',
        name: 'slot-rule',
        props: {},
    })
    expect(r.html).toContain('Interactive: what the owner does')
})

test('extra attributes become string props', async () => {
    const r = await renderMarkdown('::widget{name="slot-rule" initial="none"}')
    expect(r.segments[0]).toEqual({
        type: 'widget',
        name: 'slot-rule',
        props: { initial: 'none' },
    })
})

test('an unknown widget fails loudly', async () => {
    await expect(renderMarkdown('::widget{name="nope"}')).rejects.toThrow(
        /unknown widget "nope"/
    )
})

test('a widget with no name fails loudly', async () => {
    await expect(renderMarkdown('::widget')).rejects.toThrow(
        /widget needs a name/
    )
})

test.each([
    'At 10:30 we shipped.',
    'Note: this.',
    'See https://a.b/c:d',
    'a :b c',
    '::other{x="1"}',
    ':::note\nhi\n:::',
])('non-widget directive syntax stays literal: %s', async md => {
    const r = await renderMarkdown(md)
    expect(r.segments).toHaveLength(1)
    expect(r.text).toContain(md.split('\n')[0].replace(/^:+/, '').slice(0, 4))
})

test('non-widget directives keep their exact source text', async () => {
    const r = await renderMarkdown('a :b c and ::x and :y[z]{w="1"}')
    expect(r.html).toBe('<p>a :b c and ::x and :y[z]{w="1"}</p>')
})

test('a body with no widgets is one html segment equal to html', async () => {
    const r = await renderMarkdown('# Hi\n\nText.')
    expect(r.segments).toEqual([{ type: 'html', html: r.html }])
})

test('headings after a widget keep ids and TOC entries', async () => {
    const r = await renderMarkdown('::widget{name="slot-rule"}\n\n## Later', {
        normalizeHeadings: true,
    })
    expect(r.toc).toEqual([{ id: 'later', depth: 2, text: 'Later' }])
    expect((r.segments[1] as { html: string }).html).toContain('id="later"')
})

test.each([
    '- ::widget{name="slot-rule"}',
    '> ::widget{name="slot-rule"}',
    '- item\n\n  ::widget{name="slot-rule"}',
])('a widget inside another block fails loudly: %s', async md => {
    await expect(renderMarkdown(md)).rejects.toThrow(
        /widget must be a top-level block/
    )
})

test.each([
    '::widget{name="slot-rule"',
    ':widget{name="slot-rule"}',
    ':::widget{name="slot-rule"}\n:::',
    'Text ::widget{name="slot-rule"}',
])('a malformed widget directive fails loudly: %s', async md => {
    await expect(renderMarkdown(md)).rejects.toThrow(/malformed widget/)
})
