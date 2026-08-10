import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import {
    getPaymentProviderLabel,
    getSellerOnboardingLabel,
} from '@/lib/status/payments';

/**
 * The settlements page names the seller account in Polish, and the names have
 * to cover every value the backend can send.
 *
 * The page used to print the enum itself (`onboarding: ACTIVE`) next to a raw
 * provider key, and an absent status fell back to the literal 'ACTIVE', so an
 * unconfirmed school read as confirmed. Both maps are mirrors of
 * `choices.py`, and a mirror nobody checks drifts, so the choices are read from
 * the backend source here rather than retyped.
 *
 * Path literal against the runner cwd (`apps/web`).
 */
const choicesPy = readFileSync('../backend/apps/payments/choices.py', 'utf8');

const membersOf = (enumName: string): string[] => {
    const start = choicesPy.indexOf(`class ${enumName}(models.TextChoices):\n`);
    assert.ok(start >= 0, `${enumName} not found in choices.py`);

    // A blank line ends the class body; the header itself is not indented, so
    // the member pattern skips it. Digits belong in both halves of a member:
    // `PRZELEWY24 = "PRZELEWY24"`.
    const block = choicesPy.slice(start).split('\n\n')[0];

    return [...block.matchAll(/^ {4}[A-Z0-9_]+ = "([A-Z0-9_]+)"/gm)].map(
        (match) => match[1],
    );
};

describe('seller onboarding status', () => {
    it('names every value the backend can send', () => {
        const members = membersOf('PaymentSellerOnboardingStatus');
        assert.ok(members.length >= 4, `only found ${members.join(', ')}`);

        for (const member of members) {
            const label = getSellerOnboardingLabel(member);
            assert.notEqual(
                label,
                'status nieznany',
                `${member} has no Polish name`,
            );
            assert.notEqual(label, member, `${member} is rendered raw`);
        }
    });

    it('reads an absent status as absent, never as confirmed', () => {
        assert.equal(getSellerOnboardingLabel(''), 'brak potwierdzenia');
        assert.notEqual(getSellerOnboardingLabel(''), 'zakończona');
    });
});

describe('payment provider', () => {
    it('names every provider the backend can send', () => {
        const members = membersOf('PaymentProvider');
        assert.ok(members.length >= 4, `only found ${members.join(', ')}`);

        for (const member of members) {
            assert.notEqual(
                getPaymentProviderLabel(member),
                'operator nieznany',
                `${member} has no Polish name`,
            );
        }
    });

    it('reads an absent provider as absent', () => {
        assert.equal(getPaymentProviderLabel(''), 'operator nieprzypisany');
    });
});
