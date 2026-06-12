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

export const getPaymentComplaintTypeLabel = (
    complaintType: PaymentComplaint['complaintType'],
) => {
    switch (complaintType) {
        case 'REFUND_REQUEST':
            return paymentComplaintTypeLabels.REFUND_REQUEST;
        case 'ACCESS_PROBLEM':
            return paymentComplaintTypeLabels.ACCESS_PROBLEM;
        case 'INVOICE_REQUEST':
            return paymentComplaintTypeLabels.INVOICE_REQUEST;
        case 'OTHER':
            return paymentComplaintTypeLabels.OTHER;
        default: {
            const exhaustiveType: never = complaintType;
            return exhaustiveType;
        }
    }
};

export const getPaymentComplaintStatusLabel = (
    status: PaymentComplaint['status'],
) => {
    switch (status) {
        case 'NEW':
            return paymentComplaintStatusLabels.NEW;
        case 'IN_REVIEW':
            return paymentComplaintStatusLabels.IN_REVIEW;
        case 'RESOLVED':
            return paymentComplaintStatusLabels.RESOLVED;
        case 'REJECTED':
            return paymentComplaintStatusLabels.REJECTED;
        case 'CANCELLED':
            return paymentComplaintStatusLabels.CANCELLED;
        default: {
            const exhaustiveStatus: never = status;
            return exhaustiveStatus;
        }
    }
};

export const getPaymentComplaintStatusVariant = (
    status: PaymentComplaint['status'],
): PaymentBadgeVariant => {
    switch (status) {
        case 'NEW':
        case 'IN_REVIEW':
            return 'pending';
        case 'RESOLVED':
            return 'success';
        case 'REJECTED':
            return 'destructive';
        case 'CANCELLED':
            return 'secondary';
        default: {
            const exhaustiveStatus: never = status;
            return exhaustiveStatus;
        }
    }
};
