import { expect, test } from 'vitest'
import type { OwnerView } from '~/widgets/sim/types'
import { visibleOwners } from '~/widgets/sim/views/OwnersView'

const owner = (
    owner: number,
    state: OwnerView['status']['state']
): OwnerView => ({
    owner,
    instance: '',
    epoch: owner,
    phase: 'serving',
    status:
        state === 'closed'
            ? { state, reason: 'fenced' }
            : state === 'paused'
              ? { state, until_us: 1 }
              : { state },
    inflight: 0,
    open_submissions: 0,
    last_seq: 0,
    last_segment: 0,
    is_final: false,
})

test('owners table keeps live and paused owners and the last two gone', () => {
    const owners = [
        ...Array.from({ length: 500 }, (_, i) =>
            owner(i, i % 2 ? 'crashed' : 'closed')
        ),
        owner(500, 'paused'),
        owner(501, 'live'),
    ]
    const { rows, hidden } = visibleOwners(owners)
    expect(rows.map(o => o.owner)).toEqual([498, 499, 500, 501])
    expect(hidden).toBe(498)
    expect(visibleOwners([owner(0, 'live')])).toEqual({
        rows: [owner(0, 'live')],
        hidden: 0,
    })
})
