import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { DriverZoneMove } from '@/app/(dashboard)/strefa-kierowcy/lib/panel/next-moves';
import { pickHomeMove } from '@/app/(dashboard)/strona-glowna/lib/blocks';

const move = (
    key: string,
    urgency: DriverZoneMove['urgency'] = 'normal',
): DriverZoneMove => ({
    key,
    title: `Zadanie ${key}`,
    reason: 'powód',
    href: '/moje-kursy',
    actionLabel: 'Otwórz',
    dueAt: null,
    urgency,
});

describe('the one move the home screen shows', () => {
    it('takes nothing when there is nothing to do', () => {
        assert.deepEqual(pickHomeMove([]), { move: null, remaining: 0 });
    });

    it('prefers an overdue move over the first one in the queue', () => {
        // A queue that shows the oldest item while a deadline has passed is a
        // queue that buried the thing that matters.
        const picked = pickHomeMove([move('a'), move('b', 'overdue')]);

        assert.equal(picked.move?.key, 'b');
        assert.equal(picked.remaining, 1);
    });

    it('keeps the queue order when nothing is overdue', () => {
        const picked = pickHomeMove([move('a', 'soon'), move('b')]);

        assert.equal(picked.move?.key, 'a');
        assert.equal(picked.remaining, 1);
    });

    it('counts everything it did not show as remaining', () => {
        const picked = pickHomeMove([move('a'), move('b'), move('c')]);

        assert.equal(picked.remaining, 2);
    });
});

describe('an offer about to lapse on the home screen', () => {
    it('beats an overdue move, because it disappears on its own', () => {
        const picked = pickHomeMove([
            move('proposal', 'expiring'),
            move('document', 'overdue'),
        ]);

        assert.equal(picked.move?.key, 'proposal');
        assert.equal(picked.remaining, 1);
    });
});
