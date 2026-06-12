import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

interface PaymentResultInfoItemProps {
    label: string;
    value: ReactNode;
    description?: ReactNode;
    className?: string;
    valueClassName?: string;
}

export const PaymentResultInfoItem = ({
    label,
    value,
    description,
    className,
    valueClassName,
}: PaymentResultInfoItemProps) => (
    <div className={cn('min-w-0 space-y-1', className)}>
        <p className="text-muted-foreground text-sm">{label}</p>
        <p className={cn('font-bold wrap-break-word', valueClassName)}>
            {value}
        </p>
        {description && (
            <p className="text-muted-foreground text-xs">{description}</p>
        )}
    </div>
);
