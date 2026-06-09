import { z } from 'zod';

import { licenseCategoryCodeSchema } from '@/lib/category';
import {
    createRawSchema,
    dateSchema,
    dateTimeSchema,
} from '@/lib/schemas/transforms';

import { monthlyIncomeSchema } from '../../(finances)/lib/schemas';

export const financePaymentStatusSchema = z.enum([
    'SUCCEEDED',
    'FAILED',
    'MISSING',
]);

export const financePaymentSchema = z.object({
    uuid: z.uuid(),
    enrollmentUuid: z.uuid(),
    paymentUuid: z.uuid().nullable(),
    studentName: z.string(),
    studentEmail: z.email(),
    courseLabel: z.string(),
    category: licenseCategoryCodeSchema,
    categoryName: z.string(),
    status: financePaymentStatusSchema,
    amount: z.number().int().min(0),
    platformFeeAmount: z.number().int().min(0),
    sellerAmount: z.number().int().min(0),
    outstandingAmount: z.number().int().min(0),
    totalPrice: z.number().int().min(0),
    paidAt: dateTimeSchema.nullable(),
    startedAt: dateSchema,
});

export const financeCategoryTotalSchema = z.object({
    category: licenseCategoryCodeSchema,
    categoryName: z.string(),
    revenue: z.number().int().min(0),
    platformFeeAmount: z.number().int().min(0),
    sellerAmount: z.number().int().min(0),
    outstandingAmount: z.number().int().min(0),
    paymentsCount: z.number().int().min(0),
});

export const financeSummarySchema = z.object({
    monthlyRevenue: z.number().int().min(0),
    monthlyPlatformFeeAmount: z.number().int().min(0),
    monthlySellerAmount: z.number().int().min(0),
    totalRevenue: z.number().int().min(0),
    totalPlatformFeeAmount: z.number().int().min(0),
    totalSellerAmount: z.number().int().min(0),
    outstandingAmount: z.number().int().min(0),
    paidCount: z.number().int().min(0),
    overdueCount: z.number().int().min(0),
});


export const financePayoutSchema = z.object({
    uuid: z.uuid(),
    status: z.string(),
    periodStart: dateSchema,
    periodEnd: dateSchema,
    grossAmount: z.number().int().min(0),
    platformFeeAmount: z.number().int().min(0),
    providerFeeAmount: z.number().int().min(0),
    sellerAmount: z.number().int().min(0),
    payoutAmount: z.number().int().min(0),
    currency: z.string(),
    scheduledAt: dateTimeSchema.nullable(),
    paidAt: dateTimeSchema.nullable(),
    notes: z.string(),
});

export const financeLastPayoutSchema = financePayoutSchema;

export const financeSettlementSchema = z.object({
    sellerAccountUuid: z.uuid().nullable(),
    sellerName: z.string(),
    sellerStatus: z.string(),
    currency: z.string(),
    grossAmount: z.number().int().min(0),
    platformFeeAmount: z.number().int().min(0),
    sellerAmount: z.number().int().min(0),
    paidPayoutAmount: z.number().int().min(0),
    scheduledPayoutAmount: z.number().int().min(0),
    pendingPayoutAmount: z.number().int().min(0),
    lastPayout: financeLastPayoutSchema.nullable(),
});

export const financeSettlementTransactionSchema = z.object({
    uuid: z.uuid(),
    providerReference: z.string(),
    productName: z.string(),
    sourceType: z.string(),
    sourceLabel: z.string(),
    amount: z.number().int().min(0),
    platformFeeAmount: z.number().int().min(0),
    sellerAmount: z.number().int().min(0),
    currency: z.string(),
    completedAt: dateTimeSchema.nullable(),
});

export const financeSettlementDetailSchema = z.object({
    summary: financeSettlementSchema,
    payouts: z.array(financePayoutSchema),
    payoutsTotalCount: z.number().int().min(0),
    transactions: z.array(financeSettlementTransactionSchema),
    transactionsTotalCount: z.number().int().min(0),
});

export const financePayoutRequestResponseSchema = z.object({
    payout: financePayoutSchema,
    settlement: financeSettlementSchema,
});

export const financeOverviewSchema = z.object({
    summary: financeSummarySchema,
    monthlyRevenue: z.array(monthlyIncomeSchema),
    categoryTotals: z.array(financeCategoryTotalSchema),
    payments: z.array(financePaymentSchema),
    paymentsTotalCount: z.number().int().min(0),
    settlement: financeSettlementSchema,
});

export const rawFinanceOverviewSchema = createRawSchema(financeOverviewSchema);
export const rawFinanceSettlementDetailSchema = createRawSchema(
    financeSettlementDetailSchema,
);

export type FinanceOverview = z.infer<typeof financeOverviewSchema>;
export type FinancePayment = z.infer<typeof financePaymentSchema>;
export type FinancePaymentStatus = z.infer<typeof financePaymentStatusSchema>;
export type FinanceCategoryTotal = z.infer<typeof financeCategoryTotalSchema>;
export type FinanceSettlement = z.infer<typeof financeSettlementSchema>;
export type FinancePayout = z.infer<typeof financePayoutSchema>;
export type FinanceSettlementDetail = z.infer<
    typeof financeSettlementDetailSchema
>;
export type FinanceSettlementTransaction = z.infer<
    typeof financeSettlementTransactionSchema
>;
