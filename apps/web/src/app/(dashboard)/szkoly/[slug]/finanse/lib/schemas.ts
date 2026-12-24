import { z } from 'zod';

import { licenseCategoryCodeSchema } from '@/lib/category';
import {
    createRawSchema,
    dateSchema,
    dateTimeSchema,
} from '@/lib/schemas/transforms';
import { paymentStatusSchema } from '@/lib/status/payments';

import { monthlyIncomeSchema } from './monthly-income-schema';

export const financePaymentSchema = z.object({
    uuid: z.uuid(),
    enrollmentUuid: z.uuid(),
    paymentUuid: z.uuid().nullable(),
    // Both empty for a reader without the student list.
    studentName: z.string(),
    studentEmail: z.union([z.email(), z.literal('')]),
    courseLabel: z.string(),
    category: licenseCategoryCodeSchema,
    categoryName: z.string(),
    status: paymentStatusSchema,
    amount: z.number().int().min(0),
    refundedAmount: z.number().int().min(0),
    platformFeeAmount: z.number().int().min(0),
    providerFeeAmount: z.number().int().min(0),
    sellerAmount: z.number().int().min(0),
    promotionCode: z.string(),
    promotionDiscountAmount: z.number().int().min(0),
    outstandingAmount: z.number().int().min(0),
    totalPrice: z.number().int().min(0),
    paidAt: dateTimeSchema.nullable(),
    refundedAt: dateTimeSchema.nullable(),
    startedAt: dateSchema,
});

const financeCategoryTotalSchema = z.object({
    category: licenseCategoryCodeSchema,
    categoryName: z.string(),
    revenue: z.number().int().min(0),
    platformFeeAmount: z.number().int().min(0),
    providerFeeAmount: z.number().int().min(0),
    sellerAmount: z.number().int().min(0),
    outstandingAmount: z.number().int().min(0),
    paymentsCount: z.number().int().min(0),
});

const financeSummarySchema = z.object({
    monthlyRevenue: z.number().int().min(0),
    monthlyPlatformFeeAmount: z.number().int().min(0),
    monthlyProviderFeeAmount: z.number().int().min(0),
    monthlySellerAmount: z.number().int().min(0),
    totalRevenue: z.number().int().min(0),
    totalPlatformFeeAmount: z.number().int().min(0),
    totalProviderFeeAmount: z.number().int().min(0),
    totalSellerAmount: z.number().int().min(0),
    outstandingAmount: z.number().int().min(0),
    paidCount: z.number().int().min(0),
    overdueCount: z.number().int().min(0),
});

const financePayoutSchema = z.object({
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
    payoutReference: z.string(),
    scheduledAt: dateTimeSchema.nullable(),
    paidAt: dateTimeSchema.nullable(),
    notes: z.string(),
});

const financeSettlementSchema = z.object({
    sellerAccountUuid: z.uuid().nullable(),
    sellerName: z.string(),
    sellerStatus: z.string(),
    provider: z.string(),
    providerAccountId: z.string(),
    onboardingStatus: z.string(),
    settlementModel: z.string(),
    payoutsManagedByProvider: z.boolean(),
    currency: z.string(),
    grossAmount: z.number().int().min(0),
    platformFeeAmount: z.number().int().min(0),
    providerFeeAmount: z.number().int().min(0),
    // Signed: a refund that keeps the commission can take more than the sale left the school.
    sellerAmount: z.number().int(),
    providerNetAmount: z.number().int(),
    providerPaidAmount: z.number().int().min(0),
    providerScheduledAmount: z.number().int().min(0),
    operatorDifferenceAmount: z.number().int(),
    refundedAfterPayoutAmount: z.number().int().min(0),
    providerPendingAmount: z.number().int().min(0),
    owedToPlatformAmount: z.number().int().min(0),
    lastProviderPayout: financePayoutSchema.nullable(),
});

const financeSettlementTransactionSchema = z.object({
    uuid: z.uuid(),
    providerReference: z.string(),
    productName: z.string(),
    sourceType: z.string(),
    sourceLabel: z.string(),
    amount: z.number().int().min(0),
    platformFeeAmount: z.number().int().min(0),
    providerFeeAmount: z.number().int().min(0),
    sellerAmount: z.number().int().min(0),
    providerNetAmount: z.number().int().min(0),
    currency: z.string(),
    completedAt: dateTimeSchema.nullable(),
});

const financeSettlementDetailSchema = z.object({
    summary: financeSettlementSchema,
    providerPayouts: z.array(financePayoutSchema),
    providerPayoutsTotalCount: z.number().int().min(0),
    transactions: z.array(financeSettlementTransactionSchema),
    transactionsTotalCount: z.number().int().min(0),
});

const financeOverviewSchema = z.object({
    summary: financeSummarySchema,
    monthlyRevenue: z.array(monthlyIncomeSchema),
    categoryTotals: z.array(financeCategoryTotalSchema),
    payments: z.array(financePaymentSchema),
    paymentsTotalCount: z.number().int().min(0),
    // Null for a member of narrower reach: the payouts are the whole school's
    // and the payments beside them are not.
    settlement: financeSettlementSchema.nullable(),
});

export const rawFinanceOverviewSchema = createRawSchema(financeOverviewSchema);
export const rawFinanceSettlementDetailSchema = createRawSchema(
    financeSettlementDetailSchema,
);

export type FinanceOverview = z.infer<typeof financeOverviewSchema>;
export type FinancePayment = z.infer<typeof financePaymentSchema>;
export type FinanceCategoryTotal = z.infer<typeof financeCategoryTotalSchema>;
export type FinanceSettlement = z.infer<typeof financeSettlementSchema>;
export type FinancePayout = z.infer<typeof financePayoutSchema>;
export type FinanceSettlementDetail = z.infer<
    typeof financeSettlementDetailSchema
>;
export type FinanceSettlementTransaction = z.infer<
    typeof financeSettlementTransactionSchema
>;
