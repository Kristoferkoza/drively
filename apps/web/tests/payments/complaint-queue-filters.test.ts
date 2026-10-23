import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    buildComplaintStatusFilterHref,
    formatComplaintWaiting,
    getPaymentComplaintAdminStats,
    resolveComplaintStatusFilter,
} from '@/app/(dashboard)/platnosci/reklamacje/components/complaint-admin-helpers';
import type { PaymentComplaint } from '@/lib/payments/schemas';
import { paymentComplaintStatusSchema } from '@/lib/payments/schemas/complaints';

const complaint = (
    overrides: Partial<PaymentComplaint> = {},
): PaymentComplaint => ({
    uuid: '6f1c5c56-6f1d-4f3e-9b8a-1a2b3c4d5e6f',
    checkoutSessionUuid: '0b7f3d2e-1c4a-4e5b-8a9d-7c6b5a4f3e2d',
    complaintType: 'ACCESS_PROBLEM',
    status: 'NEW',
    subject: 'Podwójne obciążenie',
    message: 'Pobrano dwa razy.',
    contactEmail: 'kursant@example.test',
    requestedAmount: null,
    currency: 'PLN',
    canBeDecided: true,
    canBeReopened: false,
    waitingDays: 0,
    handledAt: null,
    resolvedAt: null,
    resolutionNote: '',
    refund: null,
    refundableAmount: 0,
    canBeCancelledByUser: false,
    createdAt: '2026-10-01T10:00:00Z',
    updatedAt: '2026-10-01T10:00:00Z',
    ...overrides,
});

describe('complaint queue filters', () => {
    it('reads the open keyword the operations card links with', () => {
        assert.equal(resolveComplaintStatusFilter('OPEN'), 'OPEN');
        assert.equal(
            buildComplaintStatusFilterHref('OPEN'),
            '/platnosci/reklamacje?status=OPEN',
        );
    });

    it('reads every complaint status as its own filter', () => {
        for (const status of paymentComplaintStatusSchema.options) {
            assert.equal(resolveComplaintStatusFilter(status), status);
        }
    });

    it('drops a value the backend does not filter on', () => {
        assert.equal(resolveComplaintStatusFilter('open'), undefined);
        assert.equal(resolveComplaintStatusFilter(undefined), undefined);
    });
});

describe('complaint queue summary', () => {
    it('counts as open what the backend still lets staff decide', () => {
        const stats = getPaymentComplaintAdminStats([
            complaint(),
            complaint({ status: 'IN_REVIEW' }),
            complaint({ status: 'RESOLVED', canBeDecided: false }),
        ]);

        assert.equal(stats.totalComplaints, 3);
        assert.equal(stats.openComplaints, 2);
    });
});

describe('complaint waiting time', () => {
    it('says today for a complaint filed today and counts days after that', () => {
        assert.equal(formatComplaintWaiting(0), 'czeka od dziś');
        assert.equal(formatComplaintWaiting(1), 'czeka 1 dzień');
        assert.equal(formatComplaintWaiting(5), 'czeka 5 dni');
    });
});
