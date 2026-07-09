import { PaymentCheckoutButton } from '@/components/payments/PaymentCheckoutButton';

interface DriverZoneMaterialCheckoutButtonProps {
    postUuid: string;
    hasAccess: boolean;
    className?: string;
    size?: 'default' | 'sm';
    variant?: 'default' | 'outline';
}

export const DriverZoneMaterialCheckoutButton = ({
    postUuid,
    hasAccess,
    className,
    size = 'default',
    variant = 'default',
}: DriverZoneMaterialCheckoutButtonProps) => {
    if (hasAccess) return null;

    return (
        <PaymentCheckoutButton
            sourceType="driver_zone_material"
            sourceUuid={postUuid}
            size={size}
            variant={variant}
            className={className}
        >
            Kup przez Drivingo
        </PaymentCheckoutButton>
    );
};
