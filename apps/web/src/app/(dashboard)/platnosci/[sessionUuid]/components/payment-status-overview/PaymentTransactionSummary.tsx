import { formatDateTime } from '@/lib/formatters/date';
import { paymentTransactionStatusLabels } from '@/lib/payments/labels';
import type { PaymentCheckoutSession } from '@/lib/payments/schemas';

import { PaymentResultInfoItem } from '../PaymentResultInfoItem';

interface PaymentTransactionSummaryProps {
    session: PaymentCheckoutSession;
    shouldAutoRefresh: boolean;
}

export const PaymentTransactionSummary = ({
    session,
    shouldAutoRefresh,
}: PaymentTransactionSummaryProps) => (
    <div className="grid gap-4 rounded-none border p-4 text-sm sm:grid-cols-3">
        <PaymentResultInfoItem
            label="Status płatności"
            value={
                session.latestTransactionStatus
                    ? paymentTransactionStatusLabels[
                          session.latestTransactionStatus
                      ]
                    : 'Nie rozpoczęto'
            }
        />
        <PaymentResultInfoItem
            label="Ważność płatności"
            value={
                session.expiresAt
                    ? formatDateTime(session.expiresAt)
                    : 'Bez terminu'
            }
            description={
                shouldAutoRefresh && session.expiresAt
                    ? 'Po tym terminie rozpocznij nową płatność.'
                    : undefined
            }
        />
        <PaymentResultInfoItem
            label="Dostęp"
            value={session.accessGranted ? 'Aktywny' : 'Nieaktywny'}
        />
    </div>
);
