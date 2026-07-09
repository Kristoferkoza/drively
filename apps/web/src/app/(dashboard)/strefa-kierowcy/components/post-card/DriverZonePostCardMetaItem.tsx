import type { ReactNode } from 'react';

import type { LucideIcon } from 'lucide-react';

import { IconText } from '@/components/IconText';

interface DriverZonePostCardMetaItemProps {
    icon: LucideIcon;
    children: ReactNode;
}

export const DriverZonePostCardMetaItem = ({
    icon,
    children,
}: DriverZonePostCardMetaItemProps) => (
    <IconText
        icon={icon}
        align="start"
        size="sm"
        className="leading-relaxed"
        childrenAsText
    >
        {children}
    </IconText>
);
