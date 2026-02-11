'use client';

import type { LucideIcon } from 'lucide-react';

import { BgIcon, type BgIconColor, type BgIconSize } from '@/components/BgIcon';

import { cn } from '@/lib/cn';

interface AccountInfoTileProps {
    icon: LucideIcon;
    label: string;
    children: React.ReactNode;

    iconColor?: BgIconColor;
    iconSize?: BgIconSize;

    iconWrapperClassName?: string;
    iconClassName?: string;
    wrapperClassName?: string;
};

export const AccountInfoTile = ({
    icon,
    label,
    children,
    iconColor = 'blue',
    iconSize = 'xl',
    iconWrapperClassName,
    iconClassName,
    wrapperClassName,
}: AccountInfoTileProps) => (
    <div
        className={cn(
            'bg-muted/50 rounded-lg p-4',
            'flex items-start gap-3',
            wrapperClassName,
        )}
    >
        <BgIcon
            icon={icon}
            color={iconColor}
            size={iconSize}
            className={cn('rounded-full', iconWrapperClassName)}
            iconClassName={cn('shrink-0', iconClassName)}
        />

        <div className="min-w-0 flex-1">
            <p className="text-muted-foreground text-sm">{label}</p>
            <div className="mt-1">{children}</div>
        </div>
    </div>
);
