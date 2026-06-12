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
    <div className="flex min-w-0 items-start gap-2 leading-relaxed">
        <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
        <span className="min-w-0 wrap-break-word">{children}</span>
    </div>
);
