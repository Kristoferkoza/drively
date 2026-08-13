import type { ReactNode } from 'react';

interface PaymentResultInfoItemProps {
    label: string;
    value: ReactNode;
    description?: ReactNode;
}

export const PaymentResultInfoItem = ({
    label,
    value,
    description,
}: PaymentResultInfoItemProps) => (
    <div className="min-w-0 space-y-1">
        <p className="text-muted-foreground text-sm">{label}</p>
        <p className="font-bold wrap-break-word">{value}</p>
        {description && (
            <p className="text-muted-foreground text-xs">{description}</p>
        )}
    </div>
);
