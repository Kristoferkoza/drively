import { ReceiptText } from 'lucide-react';

import { EntityListEmptyState } from '@/components/entity';
import { StaticTable } from '@/components/static-table';

import type { FinancePayment } from '../lib/schemas';
import { financePaymentColumns } from './columns';

interface FinancePaymentsTableProps {
    payments: FinancePayment[];
}

export const FinancePaymentsTable = ({
    payments,
}: FinancePaymentsTableProps) => {
    if (payments.length === 0) {
        return (
            <EntityListEmptyState
                icon={ReceiptText}
                title="Brak płatności"
                description="Nie znaleziono płatności dla wybranych filtrów."
            />
        );
    }

    return (
        <StaticTable
            data={payments}
            columns={financePaymentColumns}
            getRowKey={(payment) => payment.uuid}
        />
    );
};
