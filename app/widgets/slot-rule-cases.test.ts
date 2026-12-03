import { expect, test } from 'vitest'
import { SLOT_CASES, slotCase } from '~/widgets/slot-rule-cases'

test('seven cases, unique keys, in the walkthrough order', () => {
    expect(SLOT_CASES.map(c => c.key)).toEqual([
        'ours',
        'none',
        'higher',
        'lower',
        'lowerafter',
        'same',
        'fail',
    ])
})

test('verdicts match the engine', () => {
    expect(slotCase('ours').tone).toBe('go')
    expect(slotCase('higher').verdict).toMatch(/Fenced/)
    expect(slotCase('same').verdict).toMatch(/Corrupt/)
    expect(slotCase('lowerafter').verdict).toMatch(/Corrupt/)
    expect(slotCase('none').tone).toBe('retry')
})

test('unknown initial falls back to ours', () => {
    expect(slotCase('bogus').key).toBe('ours')
    expect(slotCase(undefined).key).toBe('ours')
})

test('a failed GET is retried only when transient', () => {
    expect(slotCase('fail').explanation).toMatch(/permanent/i)
})
