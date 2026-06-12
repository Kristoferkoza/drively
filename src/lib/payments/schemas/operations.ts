import { z } from 'zod';

export const paymentOperationsSectionSchema = z.object({
    code: z.enum([
        'OVERDUE_CHECKOUTS',
        'STALE_CHECKOUTS',
        'PROVIDER_EVENTS',
        'OPEN_COMPLAINTS',
        'REFUNDS',
        'PAST_DUE_SUBSCRIPTIONS',
        'RECENT_FAILED_CHECKOUTS',
    ]),
    title: z.string().min(1),
    description: z.string().min(1),
    severity: z.enum(['success', 'warning', 'critical']),
    count: z.number().int().nonnegative(),
    actionLabel: z.string(),
    actionUrl: z.string(),
});

export const paymentOperationsSummarySchema = z.object({
    generatedAt: z.string().min(1),
    staleCheckoutMinutes: z.number().int().positive(),
    recentFailureDays: z.number().int().positive(),
    totals: z.object({
        pendingCheckoutCount: z.number().int().nonnegative(),
        overdueCheckoutCount: z.number().int().nonnegative(),
        staleCheckoutCount: z.number().int().nonnegative(),
        pendingProviderEventCount: z.number().int().nonnegative(),
        failedProviderEventCount: z.number().int().nonnegative(),
        openComplaintCount: z.number().int().nonnegative(),
        refundAttentionCount: z.number().int().nonnegative(),
        pastDueSubscriptionCount: z.number().int().nonnegative(),
        recentFailedCheckoutCount: z.number().int().nonnegative(),
    }),
    sections: z.array(paymentOperationsSectionSchema),
});

export type PaymentOperationsSection = z.infer<
    typeof paymentOperationsSectionSchema
>;
export type PaymentOperationsSummary = z.infer<
    typeof paymentOperationsSummarySchema
>;
