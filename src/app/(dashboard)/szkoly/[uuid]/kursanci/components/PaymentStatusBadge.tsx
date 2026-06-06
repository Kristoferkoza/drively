import { StatusBadge } from '@/components/entity';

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
    <StatusBadge
        label={getCoursePaymentStatusLabel(status)}
        variant={getPaymentStatusVariant(status)}
    />
);
