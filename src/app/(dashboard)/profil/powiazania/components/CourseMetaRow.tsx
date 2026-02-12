'use client';

import type { LucideIcon } from 'lucide-react';

import { BgIcon, type BgIconColor } from '@/components/BgIcon';

interface CourseMetaRowProps {
    icon: LucideIcon;
    iconColor: BgIconColor;
    label: string;
    children: React.ReactNode;
}

export const CourseMetaRow = ({
    icon,
    iconColor,
    label,
    children,
}: CourseMetaRowProps) => (
    <div className="flex items-center gap-2">
        <BgIcon icon={icon} color={iconColor} size="default" />
        <div className="min-w-0">
            <p className="text-muted-foreground text-xs">{label}</p>
            {children}
        </div>
    </div>
);
