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
    it('przepuszcza publikacje bez powodu i notatki', () => {
        const result = submissionModerationFormSchema.safeParse({
            action: 'PUBLISH',
            rejectionReason: '',
            note: '',
        });

        assert.equal(result.success, true);
    });

    it('wymaga powodu odrzucenia dla akcji REJECT', () => {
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

    it('wymaga notatki dla akcji REQUEST_CHANGES (takze samych spacji)', () => {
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

    it('odrzuca notatke dluzsza niz 500 znakow', () => {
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

    it('akceptuje komplet danych dla REJECT', () => {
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
    it('akceptuje decyzje bez notatki i przycina biale znaki', () => {
        const result = reportModerationFormSchema.safeParse({
            action: 'RESTORE',
            note: '  ok  ',
        });

        assert.equal(result.success, true);
        assert.equal(result.data?.note, 'ok');
    });

    it('odrzuca nieznana akcje i notatke dluzsza niz 500 znakow', () => {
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
