import type { TransitionStartFunction } from 'react';

import { ReceiptText, SearchX } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { StaticTable } from '@/components/static-table';

import type { FinancePayment } from '../lib/schemas';
import { financePaymentColumns } from './columns';

interface FinancePaymentsTableProps {
    payments: FinancePayment[];
    hasActiveFilters: boolean;
    startTransition: TransitionStartFunction;
}

export const FinancePaymentsTable = ({
    payments,
    hasActiveFilters,
    startTransition,
}: FinancePaymentsTableProps) => {
    if (payments.length === 0) {
        return (
            <EmptyState
                variant="card"
                icon={hasActiveFilters ? SearchX : ReceiptText}
                title={
                    hasActiveFilters
                        ? 'Brak pasujących płatności'
                        : 'Brak płatności'
                }
                description={
                    hasActiveFilters
                        ? 'Żadna płatność nie pasuje do wybranych filtrów. Wyczyść je, żeby zobaczyć wszystkie wpłaty.'
                        : 'Płatności pojawią się tutaj, gdy kursant zapłaci pierwszą ratę albo zaksięgujesz wpłatę ręcznie.'
                }
            />
        );
    }

    return (
        <StaticTable
            data={payments}
            columns={financePaymentColumns}
            getRowKey={(payment) => payment.uuid}
            sort={{ defaultValue: '', startTransition }}
        />
    );
};
