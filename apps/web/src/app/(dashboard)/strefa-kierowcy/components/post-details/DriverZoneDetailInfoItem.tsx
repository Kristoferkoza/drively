import type { ReactNode } from 'react';

import type { LucideIcon } from 'lucide-react';

import { IconText } from '@/components/IconText';

import { cn } from '@/lib/cn';

interface DriverZoneDetailInfoItemProps {
    icon: LucideIcon;
    children: ReactNode;
    className?: string;
}

export const DriverZoneDetailInfoItem = ({
    icon,
    children,
    className,
}: DriverZoneDetailInfoItemProps) => (
    <IconText
        icon={icon}
        align="start"
        size="sm"
        className={cn('leading-relaxed', className)}
        childrenAsText
    >
        {children}
    </IconText>
);
