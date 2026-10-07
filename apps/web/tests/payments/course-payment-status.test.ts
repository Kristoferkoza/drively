import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { financeStatusOptions } from '@/app/(dashboard)/szkoly/[slug]/finanse/lib/constants';
import { financePaymentSchema } from '@/app/(dashboard)/szkoly/[slug]/finanse/lib/schemas';
import { studentPaymentOptions } from '@/app/(dashboard)/szkoly/[slug]/kursanci/lib/constants';
import {
    getCoursePaymentStatusLabel,
    getCourseSettlementLabel,
    getCourseSettlementVariant,
    getPaymentStatusFilterLabel,
    getPaymentStatusLabel,
    getPaymentStatusVariant,
    paymentStatusValues,
} from '@/lib/status/payments';

// Refund statuses are part of the course payment domain, not an afterthought.
describe('course payment refund statuses', () => {
    it('refunds have labels and a warning variant', () => {
        assert.equal(getPaymentStatusLabel('REFUNDED'), 'Zwrócona');
        assert.equal(
            getPaymentStatusLabel('PARTIALLY_REFUNDED'),
            'Częściowo zwrócona',
        );
        assert.equal(getPaymentStatusVariant('REFUNDED'), 'warning');
        assert.equal(getPaymentStatusVariant('PARTIALLY_REFUNDED'), 'warning');
    });

    // The masculine set sits next to "kurs", so every adjectival status agrees with it;
    // both sets are pinned so one cannot collapse into the other.
    it('the masculine label set agrees with a masculine subject', () => {
        assert.equal(getCoursePaymentStatusLabel('SUCCEEDED'), 'Opłacony');
        assert.equal(getCoursePaymentStatusLabel('REFUNDED'), 'Zwrócony');
        assert.equal(
            getCoursePaymentStatusLabel('PARTIALLY_REFUNDED'),
            'Częściowo zwrócony',
        );
        assert.equal(getCoursePaymentStatusLabel('FAILED'), 'Odrzucony');
    });

    // The roster filters a course's settlement, the finance list one checkout's status.
    it('the roster filter offers the four settlement states in their order', () => {
        assert.deepEqual(
            studentPaymentOptions.map((option) => [option.value, option.label]),
            [
                ['OVERDUE', 'Z zaległością'],
                ['PAID', 'Opłacone'],
                ['PARTIALLY_PAID', 'Częściowo opłacone'],
                ['MISSING', 'Brak wpłat'],
            ],
        );
        assert.notDeepEqual(
            studentPaymentOptions.map((option) => option.value),
            financeStatusOptions.map((option) => option.value),
        );
    });

    it('a settlement state reads as the payment of the course', () => {
        assert.equal(getCourseSettlementLabel('OVERDUE'), 'Zaległość');
        assert.equal(getCourseSettlementLabel('MISSING'), 'Brak wpłat');
        assert.equal(getCourseSettlementVariant('OVERDUE'), 'destructive');
        assert.equal(getCourseSettlementVariant('PAID'), 'success');
    });

    it('the feminine set stays feminine and the two remain distinct', () => {
        assert.equal(getPaymentStatusLabel('SUCCEEDED'), 'Opłacona');
        assert.equal(getPaymentStatusLabel('FAILED'), 'Odrzucona');
    });

    it('the filter value list covers the CoursePayment domain and nothing else', () => {
        assert.deepEqual(
            [...paymentStatusValues],
            [
                'SUCCEEDED',
                'PARTIALLY_REFUNDED',
                'REFUNDED',
                'FAILED',
                'MISSING',
            ],
        );
        for (const value of paymentStatusValues) {
            assert.notEqual(getPaymentStatusFilterLabel(value), value);
        }
    });

    it('a finance row requires the refund fields and accepts the REFUNDED status', () => {
        const row = financePaymentSchema.parse({
            uuid: '7d9a4f24-1a5b-4f7e-9a44-3e1c2b8d9e10',
            enrollmentUuid: '7d9a4f24-1a5b-4f7e-9a44-3e1c2b8d9e10',
            paymentUuid: 'a6f1c3d5-2b4e-4c6d-8e9f-0a1b2c3d4e5f',
            studentName: 'Jan Zwrotny',
            studentEmail: 'jan@example.com',
            courseLabel: 'Kurs B',
            category: 'B',
            categoryName: 'Kategoria B',
            status: 'REFUNDED',
            amount: 3200,
            refundedAmount: 3200,
            platformFeeAmount: 0,
            providerFeeAmount: 0,
            sellerAmount: 0,
            promotionCode: '',
            promotionDiscountAmount: 0,
            outstandingAmount: 3200,
            totalPrice: 3200,
            paidAt: '2026-07-01T10:00:00Z',
            refundedAt: '2026-07-10T10:00:00Z',
            startedAt: '2026-07-01',
        });
        assert.equal(row.status, 'REFUNDED');
        assert.equal(row.refundedAmount, 3200);

        const missingRefundFields = financePaymentSchema.safeParse({
            uuid: '7d9a4f24-1a5b-4f7e-9a44-3e1c2b8d9e10',
            enrollmentUuid: '7d9a4f24-1a5b-4f7e-9a44-3e1c2b8d9e10',
            paymentUuid: null,
            studentName: 'Jan Zwrotny',
            studentEmail: 'jan@example.com',
            courseLabel: 'Kurs B',
            category: 'B',
            categoryName: 'Kategoria B',
            status: 'SUCCEEDED',
            amount: 3200,
            platformFeeAmount: 0,
            providerFeeAmount: 0,
            sellerAmount: 3200,
            outstandingAmount: 0,
            totalPrice: 3200,
            paidAt: '2026-07-01T10:00:00Z',
            startedAt: '2026-07-01',
        });
        assert.equal(missingRefundFields.success, false);
    });
});
