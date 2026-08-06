import { Badge } from '@/components/ui/badge';

import {
    getCoursePaymentStatusLabel,
    getPaymentStatusVariant,
} from '@/lib/status/payments';

import type { SchoolStudent } from '../lib/schemas';

type PaymentStatus = SchoolStudent['payment']['status'];

interface PaymentStatusBadgeProps {
    status: PaymentStatus;
}

export const PaymentStatusBadge = ({ status }: PaymentStatusBadgeProps) => (
    <Badge variant={getPaymentStatusVariant(status)}>
        {getCoursePaymentStatusLabel(status)}
    </Badge>
);
