import { PaymentCheckoutButton } from '@/components/payments/PaymentCheckoutButton';

import { formatMoney } from '@/lib/formatters/money';

interface DriverZoneMaterialCheckoutButtonProps {
    postUuid: string;
    hasAccess: boolean;
    priceAmount: number | null;
    priceCurrency: string;
    className?: string;
    size?: 'default' | 'sm';
    variant?: 'default' | 'outline';
}

export const DriverZoneMaterialCheckoutButton = ({
    postUuid,
    hasAccess,
    priceAmount,
    priceCurrency,
    className,
    size = 'default',
    variant = 'default',
}: DriverZoneMaterialCheckoutButtonProps) => {
    if (hasAccess || !priceAmount) return null;

    return (
        <PaymentCheckoutButton
            sourceType="driver_zone_material"
            sourceUuid={postUuid}
            size={size}
            variant={variant}
            className={className}
        >
            {`Opłać i kup za ${formatMoney(priceAmount, { currency: priceCurrency || 'PLN' })}`}
        </PaymentCheckoutButton>
    );
};
