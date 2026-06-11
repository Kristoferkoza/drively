import { z } from 'zod';

export const paymentPriceSchema = z.object({
    uuid: z.uuid(),
    code: z.string().min(1),
    label: z.string().min(1),
    amount: z.number().int().nonnegative(),
    currency: z.string().min(1),
    billingPeriod: z.string().min(1),
    durationDays: z.number().int().positive().nullable(),
    platformCommissionRate: z.number().nonnegative(),
});

export const paymentCheckoutConsentSchema = z.object({
    uuid: z.uuid().optional(),
    consentType: z.enum([
        'TERMS_AND_CONDITIONS',
        'DIGITAL_CONTENT_ACCESS',
        'REFUND_POLICY',
        'SUBSCRIPTION_RENEWAL',
    ]),
    version: z.string().min(1),
    label: z.string().min(1),
    statement: z.string().min(1),
    acceptedAt: z.string().min(1).optional(),
});

export const paymentProductSchema = z.object({
    uuid: z.uuid(),
    code: z.string().min(1),
    name: z.string().min(1),
    description: z.string(),
    productType: z.enum([
        'COURSE_ENROLLMENT',
        'THEORY_ACCESS',
        'PREMIUM_ACCESS',
        'DRIVER_ZONE_MATERIAL',
    ]),
    accessMode: z.enum(['ONE_TIME', 'LIFETIME', 'SUBSCRIPTION']),
    requiredConsents: z.array(paymentCheckoutConsentSchema),
    prices: z.array(paymentPriceSchema),
});

export const paymentProductListSchema = z.array(paymentProductSchema);

export const paymentCommissionPolicySnapshotSchema = z.object({
    policyCode: z.string(),
    policyName: z.string(),
    rate: z.string(),
    fixedFeeAmount: z.number().int().nonnegative(),
    minFeeAmount: z.number().int().nonnegative(),
    maxFeeAmount: z.number().int().nonnegative().nullable(),
});

export const paymentProviderFeePolicySnapshotSchema = z.object({
    policyCode: z.string(),
    policyName: z.string(),
    provider: z.string(),
    rate: z.string(),
    fixedFeeAmount: z.number().int().nonnegative(),
    minFeeAmount: z.number().int().nonnegative(),
    maxFeeAmount: z.number().int().nonnegative().nullable(),
});

export const emptyPaymentPromotionCodeRestrictions = {
    minimumAmount: 0,
    startsAt: null,
    endsAt: null,
    maxRedemptions: null,
    maxRedemptionsPerUser: 0,
    appliesToProductType: '',
    appliesToProductCode: '',
    appliesToProductName: '',
    appliesToPriceCode: '',
    appliesToPriceLabel: '',
    sourceType: '',
    sourceId: '',
} as const;

export const paymentPromotionCodeRestrictionsSchema = z.object({
    minimumAmount: z.number().int().nonnegative().optional().default(0),
    startsAt: z.string().nullable().optional().default(null),
    endsAt: z.string().nullable().optional().default(null),
    maxRedemptions: z
        .number()
        .int()
        .nonnegative()
        .nullable()
        .optional()
        .default(null),
    maxRedemptionsPerUser: z.number().int().nonnegative().optional().default(0),
    appliesToProductType: z.string().optional().default(''),
    appliesToProductCode: z.string().optional().default(''),
    appliesToProductName: z.string().optional().default(''),
    appliesToPriceCode: z.string().optional().default(''),
    appliesToPriceLabel: z.string().optional().default(''),
    sourceType: z.string().optional().default(''),
    sourceId: z.string().optional().default(''),
});

export const paymentPromotionCodeSnapshotSchema = z.object({
    code: z.string().optional().default(''),
    name: z.string().optional().default(''),
    discountType: z
        .enum(['NONE', 'PERCENTAGE', 'FIXED_AMOUNT'])
        .optional()
        .default('NONE'),
    discountPercent: z.string().optional().default('0.00'),
    discountAmount: z.number().int().nonnegative().optional().default(0),
    bonusEntitlementCode: z.string().optional().default(''),
    bonusEntitlementLabel: z.string().optional().default(''),
    bonusDurationDays: z
        .number()
        .int()
        .positive()
        .nullable()
        .optional()
        .default(null),
    requiresPurchase: z.boolean().optional().default(false),
    restrictions: paymentPromotionCodeRestrictionsSchema
        .optional()
        .default(emptyPaymentPromotionCodeRestrictions),
});

export const paymentPromotionRedemptionSchema = z.object({
    uuid: z.uuid(),
    promotionCode: z.string().min(1),
    promotionName: z.string().min(1),
    checkoutSessionUuid: z.uuid().nullable(),
    bonusEntitlementUuid: z.uuid().nullable(),
    status: z.enum(['APPLIED', 'REDEEMED', 'CANCELLED']),
    originalAmount: z.number().int().nonnegative(),
    discountAmount: z.number().int().nonnegative(),
    finalAmount: z.number().int().nonnegative(),
    currency: z.string().min(1),
    sourceType: z.string(),
    sourceId: z.string(),
    redeemedAt: z.string().nullable(),
    createdAt: z.string().min(1),
});

export const paymentPromotionCodePreviewSchema = z.object({
    code: z.string().min(1),
    name: z.string().min(1),
    discountType: z.enum(['NONE', 'PERCENTAGE', 'FIXED_AMOUNT']),
    discountPercent: z.string(),
    configuredDiscountAmount: z.number().int().nonnegative(),
    originalAmount: z.number().int().nonnegative(),
    discountAmount: z.number().int().nonnegative(),
    finalAmount: z.number().int().nonnegative(),
    currency: z.string().min(1),
    requiresPurchase: z.boolean(),
    bonusEntitlementCode: z.string(),
    bonusEntitlementLabel: z.string(),
    bonusDurationDays: z.number().int().positive().nullable(),
    productCode: z.string(),
    productName: z.string(),
    productType: z.string(),
    priceCode: z.string(),
    priceLabel: z.string(),
    sourceType: z.string(),
    sourceId: z.string(),
    sourceLabel: z.string(),
    restrictions: paymentPromotionCodeRestrictionsSchema,
});

export const paymentOrderLineSchema = z.object({
    uuid: z.uuid(),
    lineKey: z.string().min(1),
    productCode: z.string().min(1),
    productName: z.string().min(1),
    priceCode: z.string().nullable(),
    label: z.string().min(1),
    quantity: z.number().int().positive(),
    unitAmount: z.number().int().nonnegative(),
    totalAmount: z.number().int().nonnegative(),
    currency: z.string().min(1),
    sourceType: z.string(),
    sourceId: z.string(),
});

export const paymentRefundSchema = z.object({
    uuid: z.uuid(),
    checkoutSessionUuid: z.uuid(),
    orderUuid: z.uuid().nullable(),
    transactionUuid: z.uuid().nullable(),
    provider: z.string().min(1),
    providerReference: z.string().min(1),
    status: z.enum(['PENDING', 'SUCCEEDED', 'FAILED', 'CANCELLED']),
    amount: z.number().int().nonnegative(),
    platformFeeAmount: z.number().int().nonnegative(),
    providerFeeAmount: z.number().int().nonnegative(),
    sellerAmount: z.number().int().nonnegative(),
    currency: z.string().min(1),
    reason: z.string(),
    processedAt: z.string().nullable(),
    createdAt: z.string().min(1),
});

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

export const paymentComplaintSchema = z.object({
    uuid: z.uuid(),
    checkoutSessionUuid: z.uuid(),
    complaintType: z.enum([
        'REFUND_REQUEST',
        'ACCESS_PROBLEM',
        'INVOICE_REQUEST',
        'OTHER',
    ]),
    status: z.enum(['NEW', 'IN_REVIEW', 'RESOLVED', 'REJECTED', 'CANCELLED']),
    subject: z.string().min(1),
    message: z.string().min(1),
    contactEmail: z.string(),
    requestedAmount: z.number().int().nonnegative().nullable(),
    currency: z.string().min(1),
    handledByEmail: z.string().nullable(),
    handledAt: z.string().nullable(),
    resolvedAt: z.string().nullable(),
    resolutionNote: z.string(),
    refund: paymentRefundSchema.nullable(),
    refundableAmount: z.number().int().nonnegative(),
    canBeCancelledByUser: z.boolean(),
    createdAt: z.string().min(1),
    updatedAt: z.string().min(1),
});

export const paymentCheckoutSessionSchema = z.object({
    uuid: z.uuid(),
    productCode: z.string().min(1),
    productName: z.string().min(1),
    productType: z.string().min(1),
    priceCode: z.string().nullable(),
    priceLabel: z.string().nullable(),
    provider: z.string().min(1),
    providerReference: z.string().min(1),
    idempotencyKey: z.string(),
    status: z.enum([
        'PENDING',
        'REQUIRES_ACTION',
        'SUCCEEDED',
        'FAILED',
        'CANCELLED',
        'EXPIRED',
    ]),
    amount: z.number().int().nonnegative(),
    currency: z.string().min(1),
    platformFeeAmount: z.number().int().nonnegative(),
    providerFeeAmount: z.number().int().nonnegative(),
    sellerAmount: z.number().int().nonnegative(),
    platformCommissionRate: z.number().nonnegative(),
    commissionPolicyCode: z.string().nullable(),
    commissionPolicySnapshot: paymentCommissionPolicySnapshotSchema,
    providerFeePolicyCode: z.string().nullable(),
    providerFeePolicySnapshot: paymentProviderFeePolicySnapshotSchema,
    promotionCode: z.string().nullable(),
    promotionCodeSnapshot: paymentPromotionCodeSnapshotSchema,
    promotionDiscountAmount: z.number().int().nonnegative(),
    originalAmount: z.number().int().nonnegative(),
    promotionRedemptions: z.array(paymentPromotionRedemptionSchema),
    sourceType: z.string(),
    sourceId: z.string(),
    sourceLabel: z.string(),
    accessGranted: z.boolean(),
    failureReason: z.string(),
    orderUuid: z.uuid().nullable(),
    orderStatus: z
        .enum([
            'DRAFT',
            'PENDING_PAYMENT',
            'PAID',
            'FAILED',
            'CANCELLED',
            'EXPIRED',
            'REFUNDED',
            'PARTIALLY_REFUNDED',
        ])
        .nullable(),
    orderLines: z.array(paymentOrderLineSchema),
    refundedAmount: z.number().int().nonnegative(),
    refunds: z.array(paymentRefundSchema),
    acceptedConsents: z.array(paymentCheckoutConsentSchema),
    billingDocuments: z.array(paymentBillingDocumentSchema),
    complaints: z.array(paymentComplaintSchema),
    latestTransactionStatus: z
        .enum([
            'CREATED',
            'REQUIRES_ACTION',
            'SUCCEEDED',
            'FAILED',
            'CANCELLED',
            'EXPIRED',
            'REFUNDED',
        ])
        .nullable(),
    checkoutUrl: z.string().min(1),
    expiresAt: z.string().nullable(),
    completedAt: z.string().nullable(),
    createdAt: z.string().min(1),
});

export const paymentEntitlementSchema = z.object({
    uuid: z.uuid(),
    code: z.string().min(1),
    label: z.string().min(1),
    status: z.enum(['ACTIVE', 'EXPIRED', 'REVOKED']),
    startsAt: z.string().min(1),
    expiresAt: z.string().nullable(),
    productCode: z.string().nullable(),
    checkoutSessionUuid: z.uuid().nullable(),
    grantSource: z.enum(['CHECKOUT', 'MANUAL', 'PROMOTION', 'SUPPORT']),
    grantReason: z.string(),
    grantReference: z.string(),
    grantedByEmail: z.string().nullable(),
});

export const paymentSubscriptionSchema = z.object({
    uuid: z.uuid(),
    productCode: z.string().min(1),
    productName: z.string().min(1),
    productType: z.string().min(1),
    priceCode: z.string().min(1),
    priceLabel: z.string().min(1),
    checkoutSessionUuid: z.uuid(),
    status: z.enum(['ACTIVE', 'CANCELLED', 'EXPIRED', 'PAST_DUE']),
    currentPeriodStart: z.string().min(1),
    currentPeriodEnd: z.string().min(1),
    cancelAtPeriodEnd: z.boolean(),
    cancelledAt: z.string().nullable(),
    cancellationReason: z.string(),
    cancellationEffectiveAt: z.string().nullable(),
    cancellationPolicy: z.string().min(1),
    refundCreated: z.boolean(),
    amount: z.number().int().nonnegative(),
    currency: z.string().min(1),
    billingPeriod: z.string().min(1),
});

export const paymentCheckoutSessionListSchema = z.array(
    paymentCheckoutSessionSchema,
);
export const paymentBillingDocumentListSchema = z.array(
    paymentBillingDocumentSchema,
);
export const paymentEntitlementListSchema = z.array(paymentEntitlementSchema);
export const paymentSubscriptionListSchema = z.array(paymentSubscriptionSchema);
export const paymentPromotionRedemptionListSchema = z.array(
    paymentPromotionRedemptionSchema,
);
export const paymentPromotionRedemptionResponseSchema =
    paymentPromotionRedemptionSchema;
export const paymentPromotionCodePreviewResponseSchema =
    paymentPromotionCodePreviewSchema;
export const paymentComplaintResponseSchema = paymentComplaintSchema;
export const paymentComplaintAdminListSchema = z.array(paymentComplaintSchema);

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

export const paymentAccessSummarySchema = z.object({
    theory: z.object({
        hasTheoryAccess: z.boolean(),
        hasPremiumAccess: z.boolean(),
        freeExamAttemptsPerDay: z.number().int().nonnegative(),
        freeExamAttemptsRemainingToday: z.number().int().nonnegative(),
        canCreateExamSession: z.boolean(),
    }),
});

export type PaymentPrice = z.infer<typeof paymentPriceSchema>;
export type PaymentCheckoutConsent = z.infer<
    typeof paymentCheckoutConsentSchema
>;
export type PaymentProduct = z.infer<typeof paymentProductSchema>;
export type PaymentPromotionRedemption = z.infer<
    typeof paymentPromotionRedemptionSchema
>;
export type PaymentPromotionCodePreview = z.infer<
    typeof paymentPromotionCodePreviewSchema
>;
export type PaymentOrderLine = z.infer<typeof paymentOrderLineSchema>;
export type PaymentRefund = z.infer<typeof paymentRefundSchema>;
export type PaymentBillingDocument = z.infer<
    typeof paymentBillingDocumentSchema
>;
export type PaymentComplaint = z.infer<typeof paymentComplaintSchema>;
export type PaymentOperationsSection = z.infer<
    typeof paymentOperationsSectionSchema
>;
export type PaymentOperationsSummary = z.infer<
    typeof paymentOperationsSummarySchema
>;
export type PaymentCheckoutSession = z.infer<
    typeof paymentCheckoutSessionSchema
>;
export type PaymentEntitlement = z.infer<typeof paymentEntitlementSchema>;
export type PaymentSubscription = z.infer<typeof paymentSubscriptionSchema>;
export type PaymentAccessSummary = z.infer<typeof paymentAccessSummarySchema>;
