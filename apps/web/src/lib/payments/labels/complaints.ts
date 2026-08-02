import type { PaymentComplaint } from '../schemas';
import type { PaymentBadgeVariant } from './types';

export const paymentComplaintTypeLabels = {
    REFUND_REQUEST: 'Prośba o zwrot',
    ACCESS_PROBLEM: 'Problem z dostępem',
    INVOICE_REQUEST: 'Dokument sprzedaży',
    OTHER: 'Inna sprawa',
} as const satisfies Record<PaymentComplaint['complaintType'], string>;

export const paymentComplaintStatusLabels = {
    NEW: 'Nowa',
    IN_REVIEW: 'W weryfikacji',
    RESOLVED: 'Rozwiązana',
    REJECTED: 'Odrzucona',
    CANCELLED: 'Anulowana',
} as const satisfies Record<PaymentComplaint['status'], string>;

export const paymentComplaintStatusVariants = {
    NEW: 'pending',
    IN_REVIEW: 'pending',
    RESOLVED: 'success',
    REJECTED: 'destructive',
    CANCELLED: 'secondary',
} as const satisfies Record<PaymentComplaint['status'], PaymentBadgeVariant>;
