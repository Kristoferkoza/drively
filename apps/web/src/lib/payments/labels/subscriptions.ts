import type { PaymentSubscription } from '../schemas';

export const paymentSubscriptionStatusLabels = {
    ACTIVE: 'Aktywna',
    CANCELLED: 'Anulowana',
    EXPIRED: 'Wygasła',
    PAST_DUE: 'Wymaga płatności',
} as const satisfies Record<PaymentSubscription['status'], string>;
