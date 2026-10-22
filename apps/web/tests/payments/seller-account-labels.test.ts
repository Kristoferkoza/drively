import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    getPaymentProviderLabel,
    getPayoutStatusLabel,
    getSellerAccountStatusLabel,
    getSellerOnboardingLabel,
} from '@/lib/status/payments';

import { paymentChoiceMembers as membersOf } from '../helpers/payment-choices';

/**
 * The settlements page names every seller account value the backend can send in Polish;
 * the choices are read from the backend source, so the mirror cannot drift.
 */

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

describe('seller account and payout status', () => {
    for (const [enumName, label] of [
        ['PaymentSellerAccountStatus', getSellerAccountStatusLabel],
        ['PaymentPayoutStatus', getPayoutStatusLabel],
    ] as const) {
        it(`names every ${enumName} value the backend can send`, () => {
            const members = membersOf(enumName);
            assert.ok(members.length >= 3, `only found ${members.join(', ')}`);

            for (const member of members) {
                assert.notEqual(
                    label(member),
                    'Status nieznany',
                    `${member} has no Polish name`,
                );
            }
        });
    }

    it('names a school without a seller account', () => {
        assert.equal(getSellerAccountStatusLabel(''), 'Brak konta');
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
