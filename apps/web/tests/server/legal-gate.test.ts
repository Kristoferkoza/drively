import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import { authRoutes } from '@/lib/routes';
import {
    CONSENT_PATH,
    PENDING_LEGAL_ACCEPTANCE_CODE,
    namesPendingLegalAcceptance,
} from '@/server/legal-gate';

/**
 * An account owing an acceptance reaches the consent screen from anywhere.
 *
 * The dashboard layout redirects on the same state, but a layout and its page
 * render in parallel, so the page's own read can answer first. When it did, the
 * refusal reached the error boundary and the reader saw a crash instead of the
 * one screen that fixes it.
 *
 * Paths are literal against the runner cwd (`apps/web`).
 */

// What the backend actually sends: `PermissionDenied` with a dict detail,
// serialised by the DRF exception handler.
const refusal = (extra: Record<string, unknown> = {}) =>
    JSON.stringify({
        detail: 'Zaakceptuj aktualny regulamin i politykę prywatności, aby korzystać z konta.',
        code: PENDING_LEGAL_ACCEPTANCE_CODE,
        pendingLegalDocuments: ['terms', 'privacy'],
        ...extra,
    });

describe('a refusal that asks for an acceptance', () => {
    it('is recognised in the body the backend sends', () => {
        assert.equal(namesPendingLegalAcceptance(refusal()), true);
    });

    it('is recognised when only one document is pending', () => {
        const body = JSON.stringify({
            detail: 'x',
            code: PENDING_LEGAL_ACCEPTANCE_CODE,
            pendingLegalDocuments: ['privacy'],
        });
        assert.equal(namesPendingLegalAcceptance(body), true);
    });

    it('reads the code, not the message', () => {
        const translated = refusal({ detail: 'anything else entirely' });
        assert.equal(namesPendingLegalAcceptance(translated), true);
    });

    it('leaves every other refusal alone', () => {
        for (const body of [
            JSON.stringify({ detail: 'Brak uprawnień.' }),
            JSON.stringify({ code: 'not_found' }),
            JSON.stringify({ code: null }),
            JSON.stringify(['terms_not_accepted']),
            JSON.stringify('terms_not_accepted'),
            '',
            '<html>502</html>',
            '{"code": "terms_not_accepted"',
        ]) {
            assert.equal(namesPendingLegalAcceptance(body), false, body);
        }
    });
});

describe('the code and the destination', () => {
    it('is the code the backend raises', () => {
        const permissions = readFileSync(
            '../../apps/backend/apps/users/permissions.py',
            'utf8',
        );
        assert.ok(
            permissions.includes(
                `PENDING_ACCEPTANCE_CODE = "${PENDING_LEGAL_ACCEPTANCE_CODE}"`,
            ),
        );
    });

    it('is the address the dashboard layout redirects to', () => {
        const layout = readFileSync('src/app/(dashboard)/layout.tsx', 'utf8');
        assert.ok(layout.includes('redirect(authRoutes.consents.format())'));
        assert.equal(CONSENT_PATH, authRoutes.consents.format());
    });
});

describe('the query layer (a guard on the source)', () => {
    const source = readFileSync('src/server/query.ts', 'utf8');

    it('redirects instead of letting the refusal reach the boundary', () => {
        assert.ok(source.includes('redirect(CONSENT_PATH)'));
    });

    it('decides before the sentinel, the fallback and the nullable statuses', () => {
        const gate = source.indexOf('namesPendingLegalAcceptance(body)');
        assert.ok(gate > 0, 'the query layer does not consult the gate');
        for (const later of [
            'includesStatus(forbiddenStatuses, response.status)',
            'includesStatus(fallbackStatuses, response.status)',
            'includesStatus(nullableStatuses, response.status)',
            'throw new HttpError(',
        ]) {
            assert.ok(
                source.indexOf(later) > gate,
                `${later} is read before the consent gate`,
            );
        }
    });

    it('reads the whole body, because a truncated one cannot be parsed', () => {
        assert.ok(
            source.includes('const body = await readErrorBody(response);'),
        );
        assert.ok(source.includes('body.slice(0, ERROR_PREVIEW_LENGTH)'));
    });
});
