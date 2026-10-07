import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import { getCoursePaymentSections } from '@/app/(dashboard)/moje-kursy/lib/payment-sections';
import type { MyCourse } from '@/app/(dashboard)/moje-kursy/lib/schemas';
import { formatMoney } from '@/lib/formatters/money';

const schedule = {
    totalAmount: 4200,
    scheduledAmount: 3000,
    unscheduledAmount: 1200,
    paidAmount: 1000,
    outstandingAmount: 2000,
    installments: [
        { uuid: 'i-1', dueOn: '2026-08-01', amount: 1000, isPaid: true },
        { uuid: 'i-2', dueOn: '2026-09-01', amount: 2000, isOverdue: true },
    ],
} as unknown as MyCourse['installments'];

const noSchedule = {
    totalAmount: 0,
    scheduledAmount: 0,
    unscheduledAmount: 0,
    paidAmount: 0,
    outstandingAmount: 0,
    installments: [],
} as unknown as MyCourse['installments'];

const refundedCheckout = {
    status: 'REFUNDED',
    amount: 5000,
    refundedAmount: 5000,
} as unknown as MyCourse['payment'];

const labels = (rows: { label: string }[] | null) =>
    rows?.map((row) => row.label) ?? null;

describe('course payment section', () => {
    it('keeps a refunded first payment apart from an instalment schedule', () => {
        const { initial, schedule: plan } = getCoursePaymentSections(
            refundedCheckout,
            schedule,
        );

        assert.deepEqual(labels(initial), [
            'Status',
            'Zapłacono w Drively',
            'Zwrócono',
        ]);
        assert.deepEqual(labels(plan), [
            'Uzgodniono',
            'Wpłacono',
            'Pozostało',
            'Raty pokrywają',
        ]);
        assert.ok(!labels(plan)?.includes('Zwrócono'));
    });

    it('shows only the schedule for a course the school entered itself', () => {
        const { initial, schedule: plan } = getCoursePaymentSections(
            null,
            schedule,
        );

        assert.equal(initial, null);
        assert.deepEqual(labels(plan), [
            'Uzgodniono',
            'Wpłacono',
            'Pozostało',
            'Raty pokrywają',
        ]);
    });

    it('says how much of the course price the instalments cover', () => {
        const { schedule: plan } = getCoursePaymentSections(null, schedule);

        assert.equal(
            plan?.find((row) => row.label === 'Raty pokrywają')?.value,
            `${formatMoney(3000)} z ${formatMoney(4200)}`,
        );
    });

    it('has no schedule block when the office agreed no instalments', () => {
        const { schedule: plan } = getCoursePaymentSections(
            refundedCheckout,
            noSchedule,
        );

        assert.equal(plan, null);
    });

    it('leaves the payment status out of the course header and the list card', () => {
        const sources = [
            readFileSync(
                'src/app/(dashboard)/moje-kursy/components/CourseHero.tsx',
                'utf8',
            ),
            readFileSync(
                'src/app/(dashboard)/moje-kursy/components/CourseCard.tsx',
                'utf8',
            ),
        ];
        for (const source of sources)
            assert.doesNotMatch(source, /PaymentStatus|course\.payment/);
    });
});
