import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import {
    getDocumentStateLabel,
    getDocumentStateVariant,
} from '@/lib/status/documents';

// Literal path relative to the runner's cwd (`apps/web`).
const itemsSource = readFileSync(
    'src/components/course-readiness/readiness-card/CourseReadinessItems.tsx',
    'utf8',
);
const documentsSource = readFileSync(
    'src/components/course-readiness/readiness-card/CourseReadinessDocuments.tsx',
    'utf8',
);

describe('document requirement states', () => {
    it('names the four states formalities show', () => {
        assert.deepEqual(
            (
                [
                    'MISSING',
                    'DELIVERED',
                    'NEEDS_CORRECTION',
                    'ACCEPTED',
                ] as const
            ).map((state) => [
                getDocumentStateLabel(state),
                getDocumentStateVariant(state),
            ]),
            [
                ['Brakuje', 'warning'],
                ['Dostarczony, szkoła sprawdza', 'pending'],
                ['Do poprawy', 'destructive'],
                ['Przyjęty', 'success'],
            ],
        );
    });

    it('badges a document by its state, not by the office status', () => {
        assert.match(
            documentsSource,
            /getDocumentStateLabel\(document\.state\)/,
        );
        assert.doesNotMatch(documentsSource, /getDocumentStatusLabel/);
    });

    it('centres the status icon on the height of the row', () => {
        assert.match(
            itemsSource,
            /<div className="flex items-center gap-3">\s*<ReadinessStatusIcon/,
        );
    });
});
