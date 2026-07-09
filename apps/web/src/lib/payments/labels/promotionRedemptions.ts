import type { PaymentPromotionRedemption } from '../schemas';
import type { PaymentBadgeVariant } from './types';

export const paymentPromotionRedemptionStatusLabels = {
    APPLIED: 'Zastosowany',
    REDEEMED: 'Zrealizowany',
    CANCELLED: 'Anulowany',
} as const satisfies Record<PaymentPromotionRedemption['status'], string>;

export const paymentPromotionRedemptionStatusVariants = {
    APPLIED: 'pending',
    REDEEMED: 'success',
    CANCELLED: 'secondary',
} as const satisfies Record<
    PaymentPromotionRedemption['status'],
    PaymentBadgeVariant
>;
