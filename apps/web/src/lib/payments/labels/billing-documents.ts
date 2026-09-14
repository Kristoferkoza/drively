import type { PaymentBillingDocument } from '../schemas';

// The label names a payment confirmation, not a receipt from a seller Drively
// usually is not: the school sells the product and Drively takes a commission.
export const paymentBillingDocumentTypeLabels = {
    RECEIPT: 'Potwierdzenie wpłaty',
    INVOICE: 'Faktura',
} as const satisfies Record<PaymentBillingDocument['documentType'], string>;

export const paymentBillingDocumentStatusLabels = {
    ISSUED: 'Wystawiony',
    CANCELLED: 'Anulowany',
} as const satisfies Record<PaymentBillingDocument['status'], string>;
