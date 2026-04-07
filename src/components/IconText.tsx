import React from 'react';

import type { LucideIcon } from 'lucide-react';

import { BgIcon, type BgIconColor } from '@/components/BgIcon';

import { cn } from '@/lib/cn';

interface IconTextProps extends React.HTMLAttributes<HTMLDivElement> {
    icon?: LucideIcon;
    iconClassName?: string;
    align?: 'center' | 'start';
    showBackground?: boolean;
    bgColor?: BgIconColor;
    children: React.ReactNode;
}

export const IconText = ({
    icon: Icon,
    iconClassName,
    align = 'center',
    showBackground = false,
    bgColor = 'blue',
    children,
    className,
    ...props
}: IconTextProps) => (
    <div
        className={cn(
            'flex gap-2',
            align === 'center' && 'items-center',
            className,
        )}
        {...props}
    >
        {Icon ? (
            showBackground ? (
                <BgIcon
                    icon={Icon}
                    color={bgColor}
                    iconClassName={iconClassName}
                />
            ) : (
                <Icon
                    className={cn(
                        'size-5 shrink-0 text-gray-500',
                        iconClassName,
                    )}
                    aria-hidden="true"
                />
            )
        ) : (
            <span
                className={cn('size-5 shrink-0', iconClassName)}
                aria-hidden="true"
            />
        )}

        {children}
    </div>
);
