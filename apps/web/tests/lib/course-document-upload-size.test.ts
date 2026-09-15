import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    MAX_COURSE_DOCUMENT_BYTES,
    courseDocumentUploadSchema,
} from '@/lib/course-readiness/schemas';

/**
 * The form promises 10 MB and the backend accepts 10 MB, so the action must not
 * refuse a scan in between. A photographed medical certificate is routinely 6 to
 * 10 MB, and without this the only answer was the server action's own 413.
 */

const documentUuid = '3f0b2f0e-6a1a-4b0e-9a2c-2b6a4f0c8d11';

const fileOf = (bytes: number): File =>
    new File([new Uint8Array(bytes)], 'orzeczenie.pdf', {
        type: 'application/pdf',
    });

describe('courseDocumentUploadSchema', () => {
    it('accepts a scan right at the promised ceiling', () => {
        const parsed = courseDocumentUploadSchema.safeParse({
            documentUuid,
            file: fileOf(MAX_COURSE_DOCUMENT_BYTES),
        });

        assert.equal(parsed.success, true);
    });

    it('refuses a bigger one with the size in the sentence', () => {
        const parsed = courseDocumentUploadSchema.safeParse({
            documentUuid,
            file: fileOf(MAX_COURSE_DOCUMENT_BYTES + 1),
        });

        assert.equal(parsed.success, false);
        assert.match(
            parsed.error?.issues[0]?.message ?? '',
            /Maksymalny rozmiar to 10 MB/,
        );
    });

    it('still refuses an empty file with its own sentence', () => {
        const parsed = courseDocumentUploadSchema.safeParse({
            documentUuid,
            file: fileOf(0),
        });

        assert.equal(parsed.success, false);
        assert.match(
            parsed.error?.issues[0]?.message ?? '',
            /Wybierz plik dokumentu/,
        );
    });
});
