import { z } from 'zod';

export const paymentBillingDocumentSchema = z.object({
    uuid: z.uuid(),
    checkoutSessionUuid: z.uuid(),
    orderUuid: z.uuid().nullable(),
    documentType: z.enum(['RECEIPT', 'INVOICE']),
    status: z.enum(['ISSUED', 'CANCELLED']),
    number: z.string().min(1),
    buyerName: z.string().min(1),
    buyerTaxId: z.string(),
    buyerEmail: z.string(),
    issueDate: z.string().min(1),
    saleDate: z.string().min(1),
    amount: z.number().int().nonnegative(),
    currency: z.string().min(1),
    providerReference: z.string(),
    downloadUrl: z.string(),
    createdAt: z.string().min(1),
});

export const paymentBillingDocumentListSchema = z.array(
    paymentBillingDocumentSchema,
);

export type PaymentBillingDocument = z.infer<
    typeof paymentBillingDocumentSchema
>;
