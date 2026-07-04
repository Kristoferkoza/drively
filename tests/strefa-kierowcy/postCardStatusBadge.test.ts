import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getDriverZonePostCardStatusBadge } from '@/app/(dashboard)/strefa-kierowcy/components/post-card/postCardStatusBadge';

const base = {
    isLegalAlert: false,
    contentFreshnessStatus: 'CURRENT',
    contentFreshnessStatusLabel: null,
    isFeatured: false,
};

describe('getDriverZonePostCardStatusBadge', () => {
    it('alert prawny ma najwyższy priorytet', () => {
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

    it('nieaktualność treści ma priorytet nad Polecane', () => {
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

    it('Polecane gdy brak alertu i treść aktualna', () => {
        assert.deepEqual(
            getDriverZonePostCardStatusBadge({ ...base, isFeatured: true }),
            { label: 'Polecane', variant: 'default' },
        );
    });

    it('brak badge gdy nic nie pasuje', () => {
        assert.equal(getDriverZonePostCardStatusBadge(base), null);
    });

    it('nieaktualność bez etykiety nie tworzy badge', () => {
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
