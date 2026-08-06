import { Badge } from '@/components/ui/badge';

import {
    getPaymentStatusLabel,
    getPaymentStatusVariant,
} from '@/lib/status/payments';

import type { FinancePaymentStatus } from '../lib/schemas';

interface FinanceStatusBadgeProps {
    status: FinancePaymentStatus;
}

export const FinanceStatusBadge = ({ status }: FinanceStatusBadgeProps) => (
    <Badge variant={getPaymentStatusVariant(status)}>
        {getPaymentStatusLabel(status)}
    </Badge>
);
