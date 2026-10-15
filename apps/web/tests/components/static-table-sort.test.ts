import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import {
    getNextSortValue,
    getSortDirection,
    getSortOptions,
} from '@/components/static-table/sort';

describe('a sortable table header', () => {
    it('puts the largest on top first and reverses on the second click', () => {
        assert.equal(getNextSortValue('', 'outstanding'), 'outstanding-desc');
        assert.equal(
            getNextSortValue('outstanding-desc', 'outstanding'),
            'outstanding-asc',
        );
        assert.equal(
            getNextSortValue('outstanding-asc', 'outstanding'),
            'outstanding-desc',
        );
        assert.equal(
            getNextSortValue('amount-asc', 'outstanding'),
            'outstanding-desc',
        );
    });

    it('marks only the column the list is ordered by', () => {
        assert.equal(getSortDirection('free-hours-desc', 'free-hours'), 'desc');
        assert.equal(getSortDirection('free-hours-asc', 'free-hours'), 'asc');
        assert.equal(getSortDirection('free-hours-desc', 'hours'), null);
        assert.equal(getSortDirection('', 'free-hours'), null);
    });

    it('offers the card layout both directions of every sortable column', () => {
        const options = getSortOptions<unknown>([
            { header: 'Kursant', cell: () => null },
            { header: 'Zaległość', sortKey: 'outstanding', cell: () => null },
        ]);

        assert.deepEqual(options, [
            { label: 'Zaległość: malejąco', value: 'outstanding-desc' },
            { label: 'Zaległość: rosnąco', value: 'outstanding-asc' },
        ]);
    });
});

// Paths are literal against the runner's cwd (`apps/web`).
const TABLES = [
    {
        columns:
            'src/app/(dashboard)/szkoly/[slug]/finanse/components/columns.tsx',
        backend: '../backend/apps/schools/services/finance_reports.py',
        keys: ['amount', 'seller', 'paid-at', 'outstanding'],
    },
    {
        columns:
            'src/app/(dashboard)/szkoly/[slug]/finanse/zamowienia/components/columns.tsx',
        backend: '../backend/apps/schools/selectors/service_orders.py',
        keys: ['amount', 'purchased'],
    },
    {
        columns:
            'src/app/(dashboard)/szkoly/[slug]/pracownicy/obciazenie/components/columns.tsx',
        backend: '../backend/apps/schools/selectors/staff_workload.py',
        keys: ['available', 'scheduled', 'free-hours', 'queue'],
    },
];

describe('the sorted lists of payments, orders and workload', () => {
    it('sort by keys the backend orders by', () => {
        for (const { columns, backend, keys } of TABLES) {
            const source = readFileSync(columns, 'utf8');
            const backendSource = readFileSync(backend, 'utf8');
            const sortKeys = [...source.matchAll(/sortKey: '([^']+)'/g)].map(
                ([, key]) => key,
            );

            assert.deepEqual(sortKeys, keys, columns);
            for (const key of keys) {
                assert.ok(
                    backendSource.includes(`"${key}":`),
                    `${backend} does not order by ${key}`,
                );
            }
        }
    });
});
