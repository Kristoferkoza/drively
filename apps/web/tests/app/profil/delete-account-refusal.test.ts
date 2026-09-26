import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { DELETE_ACCOUNT_MUTATION } from '@/app/(dashboard)/profil/akcje/lib/constants';
import { readMutation } from '@/server/read-mutation';

const LAST_HOLDER_REFUSAL =
    'Nie możesz usunąć konta, bo jesteś ostatnią osobą z pełnym dostępem w szkole OSK Test. ' +
    'Najpierw nadaj pełny dostęp komuś innemu, żeby szkoła nie została bez nikogo, kto nią zarządza.';

describe('account deletion refusal', () => {
    it('reaches the dialog as the backend sentence for the last full-access holder', async () => {
        const response = new Response(
            JSON.stringify({
                detail: LAST_HOLDER_REFUSAL,
                codes: 'last_full_access_account_deletion',
            }),
            { status: 403, headers: { 'content-type': 'application/json' } },
        );

        const result = await readMutation(response, DELETE_ACCOUNT_MUTATION);

        assert.equal(result.deleted, null);
        assert.equal(result.errorMessage, LAST_HOLDER_REFUSAL);
    });
});
