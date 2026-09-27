import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import {
    hasActiveDriverZoneListFilters,
    type DriverZoneListSearchParams,
} from '@/app/(dashboard)/strefa-kierowcy/components/list-page/driver-zone-kind-page-params';
import { driverZoneFilterParsers } from '@/app/(dashboard)/strefa-kierowcy/lib/searchParams';

const defaults = {
    ...Object.fromEntries(
        Object.keys(driverZoneFilterParsers).map((key) => [key, '']),
    ),
    sortowanie: 'NEWEST',
    limit: 20,
    offset: 40,
    // The loader hands these over too; they are never empty and not filters.
    strona: 2,
    rozmiarStrony: 20,
} as unknown as DriverZoneListSearchParams;

describe('hasActiveDriverZoneListFilters', () => {
    it('sees no filter in the defaults, whatever page the reader is on', () => {
        assert.equal(hasActiveDriverZoneListFilters(defaults), false);
    });

    it('sees a search, any filter and a changed sort', () => {
        assert.equal(
            hasActiveDriverZoneListFilters({ ...defaults, szukaj: 'rondo' }),
            true,
        );
        assert.equal(
            hasActiveDriverZoneListFilters({
                ...defaults,
                poziomWplywu: 'HIGH',
            }),
            true,
        );
        assert.equal(
            hasActiveDriverZoneListFilters({
                ...defaults,
                sortowanie: 'OLDEST',
            }),
            true,
        );
    });
});

describe('driver zone filter names', () => {
    it('are written once, in the URL parsers', () => {
        // Literal paths relative to the runner's cwd (`apps/web`).
        const filterTypes = readFileSync(
            'src/app/(dashboard)/strefa-kierowcy/components/filters/types.ts',
            'utf8',
        );
        const listParams = readFileSync(
            'src/app/(dashboard)/strefa-kierowcy/components/list-page/driver-zone-kind-page-params.ts',
            'utf8',
        );

        assert.doesNotMatch(filterTypes, /aktualnoscTresci:\s*string/);
        assert.doesNotMatch(listParams, /aktualnoscTresci:\s*string/);
        assert.match(listParams, /DriverZoneFilterValues & \{/);
    });
});
