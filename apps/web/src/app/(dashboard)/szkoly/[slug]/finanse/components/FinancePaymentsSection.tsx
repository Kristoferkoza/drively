'use client';

import { useTransition } from 'react';

import { EntityListContent } from '@/components/entity';
import { Pagination } from '@/components/pagination';

import type { LicenseCategory } from '@/lib/category';

import type { FinancePayment } from '../lib/schemas';
import { FinanceFilters } from './FinanceFilters';
import { FinancePaymentsTable } from './FinancePaymentsTable';

interface FinancePaymentsSectionProps {
    payments: FinancePayment[];
    paymentsTotalCount: number;
    categories: LicenseCategory[];
    hasActiveFilters: boolean;
}

export const FinancePaymentsSection = ({
    payments,
    paymentsTotalCount,
    categories,
    hasActiveFilters,
}: FinancePaymentsSectionProps) => {
    const [pending, startTransition] = useTransition();

    return (
        <div className="space-y-4" aria-busy={pending}>
            <FinanceFilters
                startTransition={startTransition}
                categories={categories}
            />
            <EntityListContent pending={pending}>
                <FinancePaymentsTable
                    payments={payments}
                    hasActiveFilters={hasActiveFilters}
                    startTransition={startTransition}
                />
                <Pagination
                    totalItems={paymentsTotalCount}
                    pending={pending}
                    startTransition={startTransition}
                />
            </EntityListContent>
        </div>
    );
};
