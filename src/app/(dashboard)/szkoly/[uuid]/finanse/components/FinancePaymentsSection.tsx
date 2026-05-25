'use client';

import { useTransition } from 'react';

import type { FinancePayment } from '../lib/schemas';
import { FinanceFilters } from './FinanceFilters';
import { FinancePaymentsTable } from './FinancePaymentsTable';

interface FinancePaymentsSectionProps {
    payments: FinancePayment[];
}

export const FinancePaymentsSection = ({ payments }: FinancePaymentsSectionProps) => {
    const [pending, startTransition] = useTransition();

    return (
        <div className="space-y-4" aria-busy={pending}>
            <FinanceFilters startTransition={startTransition} />
            <div className={pending ? 'opacity-60' : undefined}>
                <FinancePaymentsTable payments={payments} />
            </div>
        </div>
    );
};
