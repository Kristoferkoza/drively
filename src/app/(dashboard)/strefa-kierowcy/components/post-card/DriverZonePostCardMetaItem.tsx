import type { ReactNode } from 'react';

import type { LucideIcon } from 'lucide-react';

interface DriverZonePostCardMetaItemProps {
    icon: LucideIcon;
    children: ReactNode;
}

export const DriverZonePostCardMetaItem = ({
    icon: Icon,
    children,
}: DriverZonePostCardMetaItemProps) => (
    <div className="flex items-center gap-2">
        <Icon className="size-4 shrink-0" aria-hidden="true" />
        <span>{children}</span>
    </div>
);
