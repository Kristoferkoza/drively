import type { PaymentEntitlement } from '../schemas';

const paymentEntitlementStatusLabels = {
    ACTIVE: 'Aktywny',
    EXPIRED: 'Wygasły',
    REVOKED: 'Cofnięty',
} as const satisfies Record<PaymentEntitlement['status'], string>;

export const getPaymentEntitlementStatusLabel = ({
    status,
    isActive,
}: Pick<PaymentEntitlement, 'status' | 'isActive'>) =>
    paymentEntitlementStatusLabels[
        status === 'ACTIVE' && !isActive ? 'EXPIRED' : status
    ];

export const paymentEntitlementGrantSourceLabels = {
    CHECKOUT: 'Zakup',
    MANUAL: 'Nadany ręcznie',
    PROMOTION: 'Promocja',
    SUPPORT: 'Obsługa klienta',
    SCHOOL: 'Nadany przez szkołę',
} as const satisfies Record<PaymentEntitlement['grantSource'], string>;
