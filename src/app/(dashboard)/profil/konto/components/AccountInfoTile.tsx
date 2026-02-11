'use client';

import type { LucideIcon } from 'lucide-react';

import { cn } from '@/lib/cn';

type AccountInfoTileProps = {
    icon: LucideIcon;
    label: string;
    children: React.ReactNode;

    iconWrapperClassName?: string;
    iconClassName?: string;
    wrapperClassName?: string;
};

export const AccountInfoTile = ({
    icon: Icon,
    label,
    children,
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
        <div
            className={cn(
                'size-10 shrink-0 rounded-full',
                'flex items-center justify-center',
                'bg-primary/10 text-primary',
                iconWrapperClassName,
            )}
        >
            <Icon
                className={cn('size-5 shrink-0', iconClassName)}
                aria-hidden="true"
            />
        </div>

        <div className="min-w-0 flex-1">
            <p className="text-muted-foreground text-sm">{label}</p>
            <div className="mt-1">{children}</div>
        </div>
    </div>
);
