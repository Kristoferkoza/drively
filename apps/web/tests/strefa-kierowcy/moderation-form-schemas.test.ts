import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    reportModerationFormSchema,
    submissionModerationFormSchema,
} from '@/app/(dashboard)/strefa-kierowcy/lib/schemas';

const getFieldMessage = (
    result: {
        success: boolean;
        error?: { issues: Array<{ path: PropertyKey[]; message: string }> };
    },
    field: string,
): string | undefined =>
    result.error?.issues.find((issue) => issue.path[0] === field)?.message;

describe('submissionModerationFormSchema', () => {
    it('accepts a PUBLISH action without a reason and a note', () => {
        const result = submissionModerationFormSchema.safeParse({
            action: 'PUBLISH',
            rejectionReason: '',
            note: '',
        });

        assert.equal(result.success, true);
    });

    it('requires a rejection reason for the REJECT action', () => {
        const result = submissionModerationFormSchema.safeParse({
            action: 'REJECT',
            rejectionReason: '',
            note: 'Notatka.',
        });

        assert.equal(result.success, false);
        assert.equal(
            getFieldMessage(result, 'rejectionReason'),
            'Wybierz powód odrzucenia zgłoszenia.',
        );
    });

    it('requires a note for the REQUEST_CHANGES action (also when it is only spaces)', () => {
        const result = submissionModerationFormSchema.safeParse({
            action: 'REQUEST_CHANGES',
            rejectionReason: '',
            note: '   ',
        });

        assert.equal(result.success, false);
        assert.equal(
            getFieldMessage(result, 'note'),
            'Napisz, co autor powinien poprawić przed ponowną publikacją.',
        );
    });

    it('rejects a note longer than 500 characters', () => {
        const result = submissionModerationFormSchema.safeParse({
            action: 'PUBLISH',
            rejectionReason: '',
            note: 'a'.repeat(501),
        });

        assert.equal(result.success, false);
        assert.equal(
            getFieldMessage(result, 'note'),
            'Notatka może mieć maksymalnie 500 znaków.',
        );
    });

    it('accepts a complete data set for REJECT', () => {
        const result = submissionModerationFormSchema.safeParse({
            action: 'REJECT',
            rejectionReason: 'SPAM',
            note: 'Tresc wyglada na spam.',
        });

        assert.equal(result.success, true);
        assert.equal(result.data?.rejectionReason, 'SPAM');
    });
});

describe('reportModerationFormSchema', () => {
    it('accepts a decision without a note and trims whitespace', () => {
        const result = reportModerationFormSchema.safeParse({
            action: 'RESTORE',
            note: '  ok  ',
        });

        assert.equal(result.success, true);
        assert.equal(result.data?.note, 'ok');
    });

    it('rejects an unknown action and a note longer than 500 characters', () => {
        assert.equal(
            reportModerationFormSchema.safeParse({
                action: 'DELETE',
                note: '',
            }).success,
            false,
        );
        const tooLong = reportModerationFormSchema.safeParse({
            action: 'ARCHIVE',
            note: 'a'.repeat(501),
        });

        assert.equal(tooLong.success, false);
        assert.equal(
            getFieldMessage(tooLong, 'note'),
            'Notatka może mieć maksymalnie 500 znaków.',
        );
    });
});
