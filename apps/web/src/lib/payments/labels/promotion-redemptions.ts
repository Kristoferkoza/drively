import type { BadgeVariant } from '@/components/ui/badge';

import type { StatusPresentation } from '@/lib/status/presentation';
import { safeGet } from '@/utils/safe-get';

import type { PaymentPromotionRedemption } from '../schemas';

type PaymentPromotionRedemptionStatus = PaymentPromotionRedemption['status'];

// Masculine throughout: the subject is "kod", not "płatność".
const PAYMENT_PROMOTION_REDEMPTION_STATUS: Record<
    PaymentPromotionRedemptionStatus,
    StatusPresentation
> = {
    APPLIED: { label: 'Zastosowany', variant: 'pending' },
    REDEEMED: { label: 'Zrealizowany', variant: 'success' },
    CANCELLED: { label: 'Anulowany', variant: 'secondary' },
};

export const getPaymentPromotionRedemptionStatusLabel = (
    status: PaymentPromotionRedemptionStatus,
): string =>
    safeGet(PAYMENT_PROMOTION_REDEMPTION_STATUS, status)?.label ?? status;

export const getPaymentPromotionRedemptionStatusVariant = (
    status: PaymentPromotionRedemptionStatus,
): BadgeVariant =>
    safeGet(PAYMENT_PROMOTION_REDEMPTION_STATUS, status)?.variant ??
    'secondary';
