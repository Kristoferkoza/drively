import type { LucideIcon } from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';
import type { BgIconColor } from '@/components/BgIcon';

export const StepRow = ({
    icon,
    title,
    description,
    color,
}: {
    icon: LucideIcon;
    title: string;
    description: string;
    color?: BgIconColor;
}) => (
    <div className="flex items-start gap-3">
        <BgIcon icon={icon} color={color} size="default" />

        <div className="space-y-1">
            <strong>{title}</strong>
            <p className="text-muted-foreground text-sm">{description}</p>
        </div>
    </div>
);
