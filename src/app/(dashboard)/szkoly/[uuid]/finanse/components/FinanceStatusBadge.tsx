import { StatusBadge } from '@/components/entity';
import type { BadgeVariant } from '@/components/ui/badge';

import type { FinancePaymentStatus } from '../lib/schemas';

interface FinanceStatusBadgeProps {
    status: FinancePaymentStatus;
}

const getStatusLabel = (status: FinancePaymentStatus): string => {
    switch (status) {
        case 'SUCCEEDED':
            return 'Opłacona';
        case 'FAILED':
            return 'Odrzucona';
        case 'MISSING':
            return 'Brak płatności';
    }
};

const getStatusVariant = (status: FinancePaymentStatus): BadgeVariant => {
    switch (status) {
        case 'SUCCEEDED':
            return 'success';
        case 'FAILED':
            return 'destructive';
        case 'MISSING':
            return 'pending';
    }
};

export const FinanceStatusBadge = ({ status }: FinanceStatusBadgeProps) => (
    <StatusBadge label={getStatusLabel(status)} variant={getStatusVariant(status)} />
);
