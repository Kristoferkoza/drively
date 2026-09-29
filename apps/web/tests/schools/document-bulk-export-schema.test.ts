import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { rawDocumentBulkExportSchema } from '@/app/(dashboard)/szkoly/[slug]/kursanci/lib/schemas/document-bulk-export';

const base = {
    fileName: 'dokumenty-osk-test-2026-06-01-2026-06-30',
    courseCount: 1,
    documentCount: 2,
    skippedCount: 1,
    maxCourses: 200,
    maxDownloadCourses: 10,
    courses: [
        {
            enrollmentUuid: '11111111-1111-1111-1111-111111111111',
            studentName: 'Jan Nowak',
            closedAt: '2026-06-20T10:00:00Z',
            documentCount: 2,
        },
    ],
    skipped: [
        {
            enrollmentUuid: '22222222-2222-2222-2222-222222222222',
            studentName: 'Ewa Stara',
            reason: 'Zaświadczenie nie zostało jeszcze wydane przez kierownika szkoły.',
        },
    ],
};

describe('document bulk export contract', () => {
    it('accepts a preview, which reports counts without the documents', () => {
        const parsed = rawDocumentBulkExportSchema.parse(base);

        assert.equal(parsed.courses[0]?.documents, undefined);
        assert.equal(parsed.documentCount, 2);
        assert.equal((parsed.skipped[0]?.reason.length ?? 0) > 0, true);
    });

    it('accepts the full export, which carries the documents per course', () => {
        const parsed = rawDocumentBulkExportSchema.parse({
            ...base,
            courses: [
                {
                    ...base.courses[0],
                    documents: [
                        {
                            key: 'trainingRecord',
                            title: 'Karta przeprowadzonych zajęć',
                            available: true,
                            reason: '',
                            route: 'dokumentacja/wydruk',
                        },
                    ],
                },
            ],
        });

        assert.equal(parsed.courses[0]?.documents?.length, 1);
    });

    it('keeps a course that was never closed, because the filter is optional', () => {
        const parsed = rawDocumentBulkExportSchema.parse({
            ...base,
            courses: [{ ...base.courses[0], closedAt: null }],
        });

        assert.equal(parsed.courses[0]?.closedAt, null);
    });
});
