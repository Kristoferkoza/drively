import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { STUDENT_INVITATION_MUTATION } from '@/app/(dashboard)/szkoly/[slug]/kursanci/lib/constants';
import { readMutation } from '@/server/read-mutation';

const MAIL_DOWN =
    'Nie udało się wysłać zaproszenia. Spróbuj ponownie za chwilę.';

describe('student invitation refusal', () => {
    it('reaches the toast whole when the mail channel is down', async () => {
        const response = new Response(
            JSON.stringify({ detail: MAIL_DOWN, codes: 'email_unavailable' }),
            { status: 503, headers: { 'content-type': 'application/json' } },
        );

        const result = await readMutation(
            response,
            STUDENT_INVITATION_MUTATION,
        );

        assert.equal(result.sent, null);
        assert.equal(result.errorMessage, MAIL_DOWN);
    });
});
