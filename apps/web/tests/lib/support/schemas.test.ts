import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    createPublicSupportReportSchema,
    createSupportReportSchema,
} from '@/lib/support/schemas';

describe('createSupportReportSchema. L26-OPER-05: the dashboard variant never requires an e-mail', () => {
    it('accepts a report with no contact e-mail, defaulting it to an empty string', () => {
        const result = createSupportReportSchema.safeParse({
            subject: 'Nie działa zapis lekcji',
            message: 'Klikam zapisz i nic się nie dzieje.',
        });

        assert.equal(result.success, true);
        assert.equal(result.data?.contactEmail, '');
    });

    it('rejects an empty subject or message', () => {
        const emptySubject = createSupportReportSchema.safeParse({
            subject: '',
            message: 'Opis problemu.',
        });
        assert.equal(emptySubject.success, false);

        const emptyMessage = createSupportReportSchema.safeParse({
            subject: 'Temat',
            message: '',
        });
        assert.equal(emptyMessage.success, false);
    });

    it('rejects a subject over 160 characters and a message over 4000', () => {
        const longSubject = createSupportReportSchema.safeParse({
            subject: 'x'.repeat(161),
            message: 'Opis problemu.',
        });
        assert.equal(longSubject.success, false);

        const longMessage = createSupportReportSchema.safeParse({
            subject: 'Temat',
            message: 'x'.repeat(4001),
        });
        assert.equal(longMessage.success, false);
    });
});

describe('createPublicSupportReportSchema. the public variant cannot assume a signed-in account', () => {
    it('rejects a report with no contact e-mail', () => {
        const result = createPublicSupportReportSchema.safeParse({
            subject: 'Temat',
            message: 'Opis problemu.',
            contactEmail: '',
        });

        assert.equal(result.success, false);
        assert.equal(
            result.error?.issues[0]?.message,
            'Podaj adres e-mail, żebyśmy mogli odpowiedzieć.',
        );
    });

    it('rejects a malformed contact e-mail', () => {
        const result = createPublicSupportReportSchema.safeParse({
            subject: 'Temat',
            message: 'Opis problemu.',
            contactEmail: 'nie-adres',
        });

        assert.equal(result.success, false);
        assert.equal(
            result.error?.issues[0]?.message,
            'Podaj poprawny adres e-mail.',
        );
    });

    it('accepts a report with a valid contact e-mail', () => {
        const result = createPublicSupportReportSchema.safeParse({
            subject: 'Temat',
            message: 'Opis problemu.',
            contactEmail: 'kursant@example.com',
        });

        assert.equal(result.success, true);
        assert.equal(result.data?.contactEmail, 'kursant@example.com');
    });
});
