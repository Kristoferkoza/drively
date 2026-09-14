import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getDriverZonePostCardStatusBadge } from '@/app/(dashboard)/strefa-kierowcy/components/post-card/post-card-status-badge';

const base = {
    isLegalAlert: false,
    contentFreshnessStatus: 'CURRENT',
    contentFreshnessStatusLabel: null,
    isFeatured: false,
};

describe('getDriverZonePostCardStatusBadge', () => {
    it('gives the legal alert the highest priority', () => {
        assert.deepEqual(
            getDriverZonePostCardStatusBadge({
                ...base,
                isLegalAlert: true,
                contentFreshnessStatus: 'OUTDATED',
                contentFreshnessStatusLabel: 'Nieaktualne',
                isFeatured: true,
            }),
            { label: 'Alert', variant: 'warning' },
        );
    });

    it('gives outdated content priority over Polecane', () => {
        assert.deepEqual(
            getDriverZonePostCardStatusBadge({
                ...base,
                contentFreshnessStatus: 'OUTDATED',
                contentFreshnessStatusLabel: 'Nieaktualne',
                isFeatured: true,
            }),
            { label: 'Nieaktualne', variant: 'warning' },
        );
    });

    it('returns Polecane when there is no alert and the content is current', () => {
        assert.deepEqual(
            getDriverZonePostCardStatusBadge({ ...base, isFeatured: true }),
            { label: 'Polecane', variant: 'default' },
        );
    });

    it('returns no badge when nothing matches', () => {
        assert.equal(getDriverZonePostCardStatusBadge(base), null);
    });

    it('does not create a badge for outdated content without a label', () => {
        assert.equal(
            getDriverZonePostCardStatusBadge({
                ...base,
                contentFreshnessStatus: 'OUTDATED',
                contentFreshnessStatusLabel: null,
            }),
            null,
        );
    });
});
