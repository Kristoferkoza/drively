import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    DEFAULT_PAGE_SIZE,
    PAGE_SIZE_OPTIONS,
    isValidPageSize,
    resolvePageSize,
} from '@/lib/pagination';

describe('isValidPageSize', () => {
    it('akceptuje wszystkie opcje z PAGE_SIZE_OPTIONS', () => {
        for (const size of PAGE_SIZE_OPTIONS) {
            assert.ok(isValidPageSize(size), `${size} powinien być poprawny`);
        }
    });

    it('odrzuca wartości spoza PAGE_SIZE_OPTIONS', () => {
        assert.equal(isValidPageSize(0), false);
        assert.equal(isValidPageSize(5), false);
        assert.equal(isValidPageSize(15), false);
        assert.equal(isValidPageSize(25), false);
        assert.equal(isValidPageSize(100), false);
        assert.equal(isValidPageSize(-1), false);
    });
});

describe('resolvePageSize', () => {
    it('zwraca poprawną wartość bez zmian', () => {
        for (const size of PAGE_SIZE_OPTIONS) {
            assert.equal(resolvePageSize(size), size);
        }
    });

    it('normalizuje niepoprawne wartości do domyślnego rozmiaru', () => {
        assert.equal(resolvePageSize(0), DEFAULT_PAGE_SIZE);
        assert.equal(resolvePageSize(5), DEFAULT_PAGE_SIZE);
        assert.equal(resolvePageSize(15), DEFAULT_PAGE_SIZE);
        assert.equal(resolvePageSize(1000), DEFAULT_PAGE_SIZE);
        assert.equal(resolvePageSize(-10), DEFAULT_PAGE_SIZE);
    });

    it('wartość domyślna jest poprawną opcją paginacji', () => {
        assert.ok(isValidPageSize(DEFAULT_PAGE_SIZE));
    });
});
