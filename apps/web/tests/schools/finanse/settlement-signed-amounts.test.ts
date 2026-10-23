import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { rawFinanceSettlementDetailSchema } from '@/app/(dashboard)/szkoly/[slug]/finanse/lib/schemas';

// The backend's settlement after a refund that kept the commission and came after the payout.
const summary = {
    seller_account_uuid: null,
    seller_name: 'OSK Test',
    seller_status: 'ACTIVE',
    provider: 'FAKE',
    provider_account_id: '',
    onboarding_status: 'COMPLETED',
    settlement_model: 'MARKETPLACE',
    payouts_managed_by_provider: true,
    currency: 'PLN',
    gross_amount: 6000,
    platform_fee_amount: 300,
    provider_fee_amount: 56,
    seller_amount: -138,
    provider_net_amount: -194,
    provider_paid_amount: 5600,
    provider_scheduled_amount: 0,
    operator_difference_amount: -44,
    refunded_after_payout_amount: 3162,
    provider_pending_amount: 0,
    owed_to_platform_amount: 3162,
    last_provider_payout: null,
};

describe('settlement summary schema', () => {
    it('accepts the signed amounts a refund after the payout leaves', () => {
        const parsed = rawFinanceSettlementDetailSchema.safeParse({
            summary,
            provider_payouts: [],
            provider_payouts_total_count: 0,
            transactions: [],
            transactions_total_count: 0,
        });

        assert.equal(parsed.success, true, JSON.stringify(parsed.error));
        assert.equal(parsed.data?.summary.providerNetAmount, -194);
        assert.equal(parsed.data?.summary.owedToPlatformAmount, 3162);
    });

    it('still refuses a negative amount owed to the platform', () => {
        const parsed = rawFinanceSettlementDetailSchema.safeParse({
            summary: { ...summary, owed_to_platform_amount: -1 },
            provider_payouts: [],
            provider_payouts_total_count: 0,
            transactions: [],
            transactions_total_count: 0,
        });

        assert.equal(parsed.success, false);
    });
});
