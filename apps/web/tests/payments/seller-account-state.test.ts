import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    describeSellerAccountState,
    type SellerAccount,
} from '@/app/(dashboard)/szkoly/[slug]/finanse/lib/seller-account-schemas';

const account = (overrides: Partial<SellerAccount> = {}): SellerAccount => ({
    status: 'NEEDS_VERIFICATION',
    statusLabel: 'Wymaga weryfikacji',
    onboardingStatus: 'NOT_STARTED',
    onboardingLabel: 'Nie rozpoczęto',
    canSell: false,
    taxId: '',
    registryId: '',
    bankAccount: '',
    companyDataSubmittedAt: null,
    ...overrides,
});

describe('describeSellerAccountState', () => {
    it('asks for the company data when nothing was submitted', () => {
        const state = describeSellerAccountState(account());

        assert.equal(state.tone, 'missing');
        assert.match(state.headline, /Podaj dane firmy/);
    });

    it('says somebody is looking at it once the data is in', () => {
        const state = describeSellerAccountState(
            account({
                onboardingStatus: 'PENDING',
                companyDataSubmittedAt: '2026-08-11T10:00:00Z',
            }),
        );

        assert.equal(state.tone, 'waiting');
        assert.match(state.headline, /czekają na weryfikację/);
    });

    it('follows canSell rather than recomputing the rule', () => {
        // The backend decides whether an account may take money. A client that
        // read the status strings instead would be a second answer to the same
        // question, and the two would drift.
        const state = describeSellerAccountState(
            account({
                status: 'ACTIVE',
                statusLabel: 'Aktywne',
                canSell: true,
                companyDataSubmittedAt: '2026-08-11T10:00:00Z',
            }),
        );

        assert.equal(state.tone, 'ready');
        assert.match(state.headline, /może przyjmować płatności/);
    });

    it('warns that changing the data switches selling off again', () => {
        const state = describeSellerAccountState(
            account({
                canSell: true,
                companyDataSubmittedAt: '2026-08-11T10:00:00Z',
            }),
        );

        assert.match(state.hint, /wyłączy sprzedaż/);
    });
});
