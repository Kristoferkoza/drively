import type { PaymentBillingDocument } from '../schemas';

export const paymentBillingDocumentTypeLabels = {
    RECEIPT: 'Rachunek',
    INVOICE: 'Faktura',
} as const satisfies Record<PaymentBillingDocument['documentType'], string>;

export const paymentBillingDocumentStatusLabels = {
    ISSUED: 'Wystawiony',
    CANCELLED: 'Anulowany',
} as const satisfies Record<PaymentBillingDocument['status'], string>;
