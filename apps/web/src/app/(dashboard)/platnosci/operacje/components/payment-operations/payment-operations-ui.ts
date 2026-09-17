import { AlertTriangle, CheckCircle2 } from 'lucide-react';

import type { BadgeVariant } from '@/components/ui/badge';

import type { PaymentOperationsSection } from '@/lib/payments/schemas';

export const getPaymentOperationsSeverityLabel = (
    severity: PaymentOperationsSection['severity'],
) => {
    switch (severity) {
        case 'success':
            return 'OK';
        case 'warning':
            return 'Do sprawdzenia';
        case 'critical':
            return 'Pilne';
    }
};

export const getPaymentOperationsSeverityVariant = (
    severity: PaymentOperationsSection['severity'],
): BadgeVariant => {
    switch (severity) {
        case 'success':
            return 'success';
        case 'warning':
            return 'warning';
        case 'critical':
            return 'destructive';
    }
};

export const getPaymentOperationsSectionIcon = (
    severity: PaymentOperationsSection['severity'],
) => {
    switch (severity) {
        case 'success':
            return CheckCircle2;
        case 'warning':
        case 'critical':
            return AlertTriangle;
        default: {
            const _exhaustive: never = severity;
            return _exhaustive;
        }
    }
};
