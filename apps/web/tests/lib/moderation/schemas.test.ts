import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { createContentReportSchema } from '@/lib/moderation/schemas';

describe('createContentReportSchema. QA-STORE-005: reporting requires a chosen reason', () => {
    it('rejects the unselected default reason', () => {
        const result = createContentReportSchema.safeParse({
            reason: '',
            note: '',
        });

        assert.equal(result.success, false);
        assert.equal(
            result.error?.issues[0]?.message,
            'Wybierz powód zgłoszenia.',
        );
    });

    it('rejects a reason the backend does not recognize', () => {
        const result = createContentReportSchema.safeParse({
            reason: 'NOT_A_REAL_REASON',
            note: '',
        });

        assert.equal(result.success, false);
    });

    it('accepts a chosen reason with an empty note, defaulting it to an empty string', () => {
        const result = createContentReportSchema.safeParse({
            reason: 'OFFENSIVE',
        });

        assert.equal(result.success, true);
        assert.equal(result.data?.reason, 'OFFENSIVE');
        assert.equal(result.data?.note, '');
    });

    it('trims the note and rejects one over 1000 characters', () => {
        const trimmed = createContentReportSchema.safeParse({
            reason: 'SPAM',
            note: '  Reklama kursu prawa jazdy z innej strony.  ',
        });
        assert.equal(trimmed.success, true);
        assert.equal(
            trimmed.data?.note,
            'Reklama kursu prawa jazdy z innej strony.',
        );

        const tooLong = createContentReportSchema.safeParse({
            reason: 'SPAM',
            note: 'x'.repeat(1001),
        });
        assert.equal(tooLong.success, false);
    });
});
