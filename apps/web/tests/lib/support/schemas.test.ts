import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getSupportReportSchema } from '@/lib/support/schemas';

const signedInSchema = getSupportReportSchema(true);
const guestSchema = getSupportReportSchema(false);

describe('support report for a signed-in reader, who never has to give an e-mail', () => {
    it('accepts a report with no contact e-mail, defaulting it to an empty string', () => {
        const result = signedInSchema.safeParse({
            subject: 'Nie działa zapis lekcji',
            message: 'Klikam zapisz i nic się nie dzieje.',
        });

        assert.equal(result.success, true);
        assert.equal(result.data?.contactEmail, '');
    });

    it('rejects an empty subject or message', () => {
        const emptySubject = signedInSchema.safeParse({
            subject: '',
            message: 'Opis problemu.',
        });
        assert.equal(emptySubject.success, false);

        const emptyMessage = signedInSchema.safeParse({
            subject: 'Temat',
            message: '',
        });
        assert.equal(emptyMessage.success, false);
    });

    it('rejects a subject over 160 characters and a message over 4000', () => {
        const longSubject = signedInSchema.safeParse({
            subject: 'x'.repeat(161),
            message: 'Opis problemu.',
        });
        assert.equal(longSubject.success, false);

        const longMessage = signedInSchema.safeParse({
            subject: 'Temat',
            message: 'x'.repeat(4001),
        });
        assert.equal(longMessage.success, false);
    });
});

describe('support report for a guest, who has no account to answer through', () => {
    it('rejects a report with no contact e-mail', () => {
        const result = guestSchema.safeParse({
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
        const result = guestSchema.safeParse({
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
        const result = guestSchema.safeParse({
            subject: 'Temat',
            message: 'Opis problemu.',
            contactEmail: 'kursant@example.com',
        });

        assert.equal(result.success, true);
        assert.equal(result.data?.contactEmail, 'kursant@example.com');
    });
});

describe('support report reply address for a signed-in reader', () => {
    it('takes a changed address, and refuses one that is not an address', () => {
        const base = { subject: 'Temat', message: 'Opis problemu.' };

        assert.equal(
            signedInSchema.safeParse({
                ...base,
                contactEmail: 'inny@example.com',
            }).data?.contactEmail,
            'inny@example.com',
        );
        assert.equal(
            signedInSchema.safeParse({ ...base, contactEmail: 'nie-adres' })
                .success,
            false,
        );
    });
});
