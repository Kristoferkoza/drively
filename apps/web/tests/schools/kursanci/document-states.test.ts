import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    DOCUMENT_STATE_FILTERS,
    toDocumentStateFilter,
} from '@/app/(dashboard)/szkoly/[slug]/kursanci/dokumenty/lib/document-states';

describe('the documents tile filter', () => {
    it('maps each Polish address segment to the state the API reads', () => {
        assert.equal(toDocumentStateFilter('do-weryfikacji'), 'DELIVERED');
        assert.equal(toDocumentStateFilter('braki'), 'MISSING');
        assert.equal(toDocumentStateFilter('do-poprawy'), 'NEEDS_CORRECTION');
        assert.equal(toDocumentStateFilter('zaakceptowane'), 'ACCEPTED');
    });

    it('filters nothing for an empty or unknown segment', () => {
        assert.equal(toDocumentStateFilter(''), '');
        assert.equal(toDocumentStateFilter('DELIVERED'), '');
    });

    it('starts with the documents waiting for the school', () => {
        assert.equal(Object.keys(DOCUMENT_STATE_FILTERS)[0], 'do-weryfikacji');
    });
});
