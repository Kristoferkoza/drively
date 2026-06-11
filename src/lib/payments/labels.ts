import type {
    PaymentBillingDocument,
    PaymentCheckoutSession,
    PaymentComplaint,
    PaymentEntitlement,
    PaymentPromotionRedemption,
    PaymentRefund,
    PaymentSubscription,
} from './schemas';

type PaymentBadgeVariant =
    | 'default'
    | 'destructive'
    | 'pending'
    | 'secondary'
    | 'success'
    | 'warning';

export const paymentCheckoutStatusLabels = {
    PENDING: 'Oczekuje',
    REQUIRES_ACTION: 'Wymaga działania',
    SUCCEEDED: 'Opłacona',
    FAILED: 'Odrzucona',
    CANCELLED: 'Anulowana',
    EXPIRED: 'Wygasła',
} as const satisfies Record<PaymentCheckoutSession['status'], string>;

export const paymentCheckoutStatusVariants = {
    PENDING: 'pending',
    REQUIRES_ACTION: 'pending',
    SUCCEEDED: 'success',
    FAILED: 'destructive',
    CANCELLED: 'destructive',
    EXPIRED: 'destructive',
} as const satisfies Record<
    PaymentCheckoutSession['status'],
    PaymentBadgeVariant
>;

export const paymentOrderStatusLabels = {
    DRAFT: 'Szkic',
    PENDING_PAYMENT: 'Oczekuje na płatność',
    PAID: 'Opłacone',
    FAILED: 'Odrzucone',
    CANCELLED: 'Anulowane',
    EXPIRED: 'Wygasłe',
    REFUNDED: 'Zwrócone',
    PARTIALLY_REFUNDED: 'Częściowo zwrócone',
} as const satisfies Record<
    NonNullable<PaymentCheckoutSession['orderStatus']>,
    string
>;

export const paymentBillingDocumentTypeLabels = {
    RECEIPT: 'Rachunek',
    INVOICE: 'Faktura',
} as const satisfies Record<PaymentBillingDocument['documentType'], string>;

export const paymentBillingDocumentStatusLabels = {
    ISSUED: 'Wystawiony',
    CANCELLED: 'Anulowany',
} as const satisfies Record<PaymentBillingDocument['status'], string>;

export const paymentRefundStatusLabels = {
    PENDING: 'Oczekuje',
    SUCCEEDED: 'Zrealizowany',
    FAILED: 'Nieudany',
    CANCELLED: 'Anulowany',
} as const satisfies Record<PaymentRefund['status'], string>;

export const getPaymentRefundStatusLabel = (status: PaymentRefund['status']) => {
    switch (status) {
        case 'PENDING':
            return paymentRefundStatusLabels.PENDING;
        case 'SUCCEEDED':
            return paymentRefundStatusLabels.SUCCEEDED;
        case 'FAILED':
            return paymentRefundStatusLabels.FAILED;
        case 'CANCELLED':
            return paymentRefundStatusLabels.CANCELLED;
        default: {
            const exhaustiveStatus: never = status;
            return exhaustiveStatus;
        }
    }
};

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

export const paymentTransactionStatusLabels = {
    CREATED: 'Utworzona',
    REQUIRES_ACTION: 'Wymaga potwierdzenia',
    SUCCEEDED: 'Potwierdzona',
    FAILED: 'Nieudana',
    CANCELLED: 'Anulowana',
    EXPIRED: 'Wygasła',
    REFUNDED: 'Zwrócona',
} as const satisfies Record<
    NonNullable<PaymentCheckoutSession['latestTransactionStatus']>,
    string
>;

export const paymentEntitlementStatusLabels = {
    ACTIVE: 'Aktywny',
    EXPIRED: 'Wygasły',
    REVOKED: 'Cofnięty',
} as const satisfies Record<PaymentEntitlement['status'], string>;

export const paymentEntitlementGrantSourceLabels = {
    CHECKOUT: 'Zakup',
    MANUAL: 'Nadany ręcznie',
    PROMOTION: 'Promocja',
    SUPPORT: 'Obsługa klienta',
} as const satisfies Record<PaymentEntitlement['grantSource'], string>;

export const paymentPromotionRedemptionStatusLabels = {
    APPLIED: 'Zastosowany',
    REDEEMED: 'Zrealizowany',
    CANCELLED: 'Anulowany',
} as const satisfies Record<PaymentPromotionRedemption['status'], string>;

export const paymentPromotionRedemptionStatusVariants = {
    APPLIED: 'pending',
    REDEEMED: 'success',
    CANCELLED: 'secondary',
} as const satisfies Record<
    PaymentPromotionRedemption['status'],
    PaymentBadgeVariant
>;

export const paymentSubscriptionStatusLabels = {
    ACTIVE: 'Aktywna',
    CANCELLED: 'Anulowana',
    EXPIRED: 'Wygasła',
    PAST_DUE: 'Wymaga płatności',
} as const satisfies Record<PaymentSubscription['status'], string>;

export const getPaymentOrderStatusLabel = (
    status: PaymentCheckoutSession['orderStatus'],
) => {
    if (!status) {
        return 'Brak zamówienia';
    }

    switch (status) {
        case 'DRAFT':
            return paymentOrderStatusLabels.DRAFT;
        case 'PENDING_PAYMENT':
            return paymentOrderStatusLabels.PENDING_PAYMENT;
        case 'PAID':
            return paymentOrderStatusLabels.PAID;
        case 'FAILED':
            return paymentOrderStatusLabels.FAILED;
        case 'CANCELLED':
            return paymentOrderStatusLabels.CANCELLED;
        case 'EXPIRED':
            return paymentOrderStatusLabels.EXPIRED;
        case 'REFUNDED':
            return paymentOrderStatusLabels.REFUNDED;
        case 'PARTIALLY_REFUNDED':
            return paymentOrderStatusLabels.PARTIALLY_REFUNDED;
        default: {
            const exhaustiveStatus: never = status;
            return exhaustiveStatus;
        }
    }
};
