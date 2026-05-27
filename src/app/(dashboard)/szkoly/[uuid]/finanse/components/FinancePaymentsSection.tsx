'use client';

import { useTransition } from 'react';

import { EntityListContent } from '@/components/entity';

import type { LicenseCategory } from '@/lib/category';

import type { FinancePayment } from '../lib/schemas';
import { FinanceFilters } from './FinanceFilters';
import { FinancePaymentsTable } from './FinancePaymentsTable';

interface FinancePaymentsSectionProps {
    payments: FinancePayment[];
    categories: LicenseCategory[];
}

export const FinancePaymentsSection = ({
    payments,
    categories,
}: FinancePaymentsSectionProps) => {
    const [pending, startTransition] = useTransition();

    return (
        <div className="space-y-4" aria-busy={pending}>
            <FinanceFilters
                startTransition={startTransition}
                categories={categories}
            />
            <EntityListContent pending={pending}>
                <FinancePaymentsTable payments={payments} />
            </EntityListContent>
        </div>
    );
};
