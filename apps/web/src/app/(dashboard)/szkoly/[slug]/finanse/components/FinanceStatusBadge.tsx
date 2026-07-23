import { StatusBadge } from '@/components/entity';

import {
    getPaymentStatusLabel,
    getPaymentStatusVariant,
} from '@/lib/status/payments';

import type { FinancePaymentStatus } from '../lib/schemas';

interface FinanceStatusBadgeProps {
    status: FinancePaymentStatus;
}

export const FinanceStatusBadge = ({ status }: FinanceStatusBadgeProps) => (
    <StatusBadge
        label={getPaymentStatusLabel(status)}
        variant={getPaymentStatusVariant(status)}
    />
);
