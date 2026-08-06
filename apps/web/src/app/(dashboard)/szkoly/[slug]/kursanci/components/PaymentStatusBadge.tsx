import { Badge } from '@/components/ui/badge';

import {
    getPaymentStatusLabel,
    getPaymentStatusVariant,
} from '@/lib/status/payments';

import type { SchoolStudent } from '../lib/schemas';

type PaymentStatus = SchoolStudent['payment']['status'];

interface PaymentStatusBadgeProps {
    status: PaymentStatus;
}

// The subject is always the payment, never the course: this badge sits under a
// "Płatność" column header in two tables and next to a payment amount in a
// third, so it takes the feminine wording.
export const PaymentStatusBadge = ({ status }: PaymentStatusBadgeProps) => (
    <Badge variant={getPaymentStatusVariant(status)}>
        {getPaymentStatusLabel(status)}
    </Badge>
);
