import { Badge, type BadgeVariant } from '@/components/ui/badge';

import type { SchoolStudent } from '../lib/schemas';

type PaymentStatus = SchoolStudent['payment']['status'];

interface PaymentStatusBadgeProps {
    status: PaymentStatus;
}

const getPaymentLabel = (status: PaymentStatus): string => {
    switch (status) {
        case 'SUCCEEDED':
            return 'Opłacony';
        case 'FAILED':
            return 'Odrzucona';
        case 'MISSING':
            return 'Brak płatności';
    }
};

const getPaymentVariant = (status: PaymentStatus): BadgeVariant => {
    switch (status) {
        case 'SUCCEEDED':
            return 'success';
        case 'FAILED':
            return 'destructive';
        case 'MISSING':
            return 'pending';
    }
};

export const PaymentStatusBadge = ({ status }: PaymentStatusBadgeProps) => (
    <Badge variant={getPaymentVariant(status)}>{getPaymentLabel(status)}</Badge>
);
