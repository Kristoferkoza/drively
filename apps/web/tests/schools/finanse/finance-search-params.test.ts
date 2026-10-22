import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    buildFinanceExportHref,
    loadFinanceExportSearchParams,
    toFinanceApiParams,
} from '@/app/(dashboard)/szkoly/[slug]/finanse/lib/searchParams';

describe('the payments list query', () => {
    it('maps every Polish URL param onto the English name the API reads', () => {
        assert.deepEqual(
            toFinanceApiParams(
                loadFinanceExportSearchParams(
                    'szukaj=Jan&kategoria=B&status=PAID&od=2026-10-01&do=2026-10-31&sortowanie=-amount',
                ),
            ),
            {
                search: 'Jan',
                category: 'B',
                status: 'PAID',
                dateFrom: '2026-10-01',
                dateTo: '2026-10-31',
                sortBy: '-amount',
            },
        );
    });

    it('links the export with the filters and order set, and nothing else', () => {
        const query = {
            ...loadFinanceExportSearchParams('szukaj=Jan Kowalski&status=PAID'),
            limit: 25,
            offset: 50,
        };
        const href = buildFinanceExportHref('autowera', query);
        const url = new URL(href, 'http://localhost');

        assert.equal(url.pathname, '/szkoly/autowera/finanse/export');
        assert.deepEqual(Object.fromEntries(url.searchParams), {
            szukaj: 'Jan Kowalski',
            status: 'PAID',
        });
    });

    it('links the bare export when nothing is filtered', () => {
        assert.equal(
            buildFinanceExportHref(
                'autowera',
                loadFinanceExportSearchParams(''),
            ),
            '/szkoly/autowera/finanse/export',
        );
    });
});
