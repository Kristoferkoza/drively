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

export const financeOverviewSchema = z.object({
    summary: financeSummarySchema,
    monthlyRevenue: z.array(monthlyIncomeSchema),
    categoryTotals: z.array(financeCategoryTotalSchema),
    payments: z.array(financePaymentSchema),
    paymentsTotalCount: z.number().int().min(0),
});

export const rawFinanceOverviewSchema = createRawSchema(financeOverviewSchema);

export type FinanceOverview = z.infer<typeof financeOverviewSchema>;
export type FinancePayment = z.infer<typeof financePaymentSchema>;
export type FinancePaymentStatus = z.infer<typeof financePaymentStatusSchema>;
export type FinanceCategoryTotal = z.infer<typeof financeCategoryTotalSchema>;
