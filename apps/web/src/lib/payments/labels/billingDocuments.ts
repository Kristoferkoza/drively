import type { PaymentBillingDocument } from '../schemas';

// QA-FIN-002: "Rachunek" read as Drively's own sales document, even for
// products the school sold and Drively only took a commission on. The label
// now names what this actually is: a payment confirmation, not a receipt
// from a seller Drively usually is not.
export const paymentBillingDocumentTypeLabels = {
    RECEIPT: 'Potwierdzenie wpłaty',
    INVOICE: 'Faktura',
} as const satisfies Record<PaymentBillingDocument['documentType'], string>;

export const paymentBillingDocumentStatusLabels = {
    ISSUED: 'Wystawiony',
    CANCELLED: 'Anulowany',
} as const satisfies Record<PaymentBillingDocument['status'], string>;
