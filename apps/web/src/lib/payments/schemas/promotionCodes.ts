import { z } from 'zod';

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

export const paymentPromotionRedemptionListSchema = z.array(
    paymentPromotionRedemptionSchema,
);
export const paymentPromotionRedemptionResponseSchema =
    paymentPromotionRedemptionSchema;
export const paymentPromotionCodePreviewResponseSchema =
    paymentPromotionCodePreviewSchema;

export type PaymentPromotionRedemption = z.infer<
    typeof paymentPromotionRedemptionSchema
>;
export type PaymentPromotionCodePreview = z.infer<
    typeof paymentPromotionCodePreviewSchema
>;
