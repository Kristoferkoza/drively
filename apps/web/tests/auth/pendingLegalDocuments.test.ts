import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { describePendingDocuments } from '@/app/(auth)/zgody/lib/documents';

describe('describePendingDocuments', () => {
    it('describes only the documents the backend asked about', () => {
        const documents = describePendingDocuments(['privacy']);

        assert.deepEqual(
            documents.map((document) => document.key),
            ['privacy'],
        );
    });

    it('keeps a fixed order whatever order the backend sends', () => {
        const documents = describePendingDocuments(['privacy', 'terms']);

        assert.deepEqual(
            documents.map((document) => document.key),
            ['terms', 'privacy'],
        );
    });

    it('drops a key this build cannot render', () => {
        const documents = describePendingDocuments(['terms', 'cookies']);

        assert.deepEqual(
            documents.map((document) => document.key),
            ['terms'],
        );
    });

    it('carries the version and the link of the rendered document', () => {
        const [terms] = describePendingDocuments(['terms']);

        assert.equal(terms.href, '/regulamin');
        assert.match(terms.version, /^\d+\.\d+$/);
        assert.equal(terms.title, 'Regulamin');
    });

    it('asks nothing when nothing is owed', () => {
        assert.deepEqual(describePendingDocuments([]), []);
    });
});
