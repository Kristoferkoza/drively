import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { describeAvailability } from '@/app/(dashboard)/wyszukiwarka/szkoly/lib/availability';

describe('describeAvailability', () => {
    it('names the nearest free slot with the day it falls on', () => {
        const label = describeAvailability({
            date: '2026-08-04',
            startsAt: '16:00',
            scheduleUpdatedAt: '2026-07-30T09:12:00Z',
        });

        assert.equal(label.kind, 'slot');
        assert.match(label.text, /Wolny termin/);
        assert.match(label.text, /16:00/);
    });

    it('says when the school last moved its schedule', () => {
        const label = describeAvailability({
            date: '2026-08-04',
            startsAt: '16:00',
            scheduleUpdatedAt: '2026-07-30T09:12:00Z',
        });

        assert.equal(
            label.kind === 'slot' && label.freshness?.startsWith('grafik z'),
            true,
        );
    });

    it('stays silent about freshness rather than printing a dash', () => {
        // The default date fallback is "-", which as "grafik z -" would read as
        // a broken label instead of an absent one.
        const label = describeAvailability({
            date: '2026-08-04',
            startsAt: '16:00',
            scheduleUpdatedAt: null,
        });

        assert.equal(label.kind === 'slot' && label.freshness, null);
    });

    it('offers contact when the school publishes no schedule', () => {
        // The common case: most schools in the index came from the public
        // register and have no Drively account.
        const label = describeAvailability(null);

        assert.equal(label.kind, 'ask');
        assert.match(label.text, /Zapytaj/);
    });
});
