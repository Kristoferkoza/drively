import { describePendingLegalDocuments } from './legal';

describe('describePendingLegalDocuments', () => {
    const versions = { terms: '2.0', privacy: '1.0' };

    it('describes only the documents the backend asked about', () => {
        const documents = describePendingLegalDocuments(['privacy'], versions);

        expect(documents.map((document) => document.key)).toEqual(['privacy']);
    });

    it('keeps a fixed order whatever order the backend sends', () => {
        const documents = describePendingLegalDocuments(
            ['privacy', 'terms'],
            versions,
        );

        expect(documents.map((document) => document.key)).toEqual([
            'terms',
            'privacy',
        ]);
    });

    it('carries the version the backend reported, never a hardcoded one', () => {
        const [terms] = describePendingLegalDocuments(['terms'], versions);

        expect(terms.version).toBe('2.0');
        expect(terms.url).toMatch(/\/regulamin$/);
    });

    it('drops a document with no current version', () => {
        // The acceptance would be refused anyway, and a checkbox promising a
        // version nobody stated is worse than no checkbox.
        const documents = describePendingLegalDocuments(['terms', 'privacy'], {
            privacy: '1.0',
        });

        expect(documents.map((document) => document.key)).toEqual(['privacy']);
    });

    it('drops a key this build cannot open', () => {
        const documents = describePendingLegalDocuments(['cookies'], {
            cookies: '1.0',
        });

        expect(documents).toEqual([]);
    });

    it('asks nothing when nothing is owed', () => {
        expect(describePendingLegalDocuments([], versions)).toEqual([]);
    });
});
