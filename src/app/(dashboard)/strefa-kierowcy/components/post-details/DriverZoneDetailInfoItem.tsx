import type { ReactNode } from 'react';

import type { LucideIcon } from 'lucide-react';

import { cn } from '@/lib/cn';

interface DriverZoneDetailInfoItemProps {
    icon: LucideIcon;
    children: ReactNode;
    className?: string;
}

export const DriverZoneDetailInfoItem = ({
    icon: Icon,
    children,
    className,
}: DriverZoneDetailInfoItemProps) => (
    <div
        className={cn(
            'flex min-w-0 items-start gap-2 leading-relaxed',
            className,
        )}
    >
        <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <span className="min-w-0 wrap-break-word">{children}</span>
    </div>
);
