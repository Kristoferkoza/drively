import type { LucideIcon } from 'lucide-react';

import { cn } from '@/lib/cn';

import type { AccentVariants } from '../lib/types';
import { getAccentClasses } from '../lib/utils';

export interface QuickModeCardProps {
    title: string;
    description: string;
    icon: LucideIcon;
    accent: AccentVariants;
    onClick: () => void;
    className?: string;
    disabled?: boolean;
    badgeCount?: number;
}

export type QuickModeCardConfig = {
    key: string;
} & QuickModeCardProps;

export const QuickModeCard = ({
    title,
    description,
    icon: Icon,
    accent,
    onClick,
    className,
    disabled = false,
    badgeCount,
}: QuickModeCardProps) => {
    const { hoverBorderClassName, iconWrapperClassName, iconClassName } =
        getAccentClasses(accent);

    const shouldShowBadge = typeof badgeCount === 'number' && badgeCount > 0;

    return (
        <button
            type="button"
            onClick={onClick}
            disabled={disabled}
            className={cn(
                'group border-border bg-card flex items-center gap-3 rounded-lg border p-4 transition-all',
                'hover:bg-accent/20 focus-visible:focus-ring disabled:cursor-not-allowed disabled:opacity-50',
                hoverBorderClassName,
                className,
            )}
        >
            <div
                className={cn(
                    'relative flex size-10 shrink-0 items-center justify-center rounded-md transition-colors',
                    iconWrapperClassName,
                )}
            >
                <Icon className={cn('size-5 shrink-0', iconClassName)} />

                {shouldShowBadge && (
                    <span className="bg-destructive text-destructive-foreground text-xxs absolute -top-1 -right-1 flex size-5 items-center justify-center rounded-full leading-0 font-bold">
                        {badgeCount > 99 ? '99+' : badgeCount}
                    </span>
                )}
            </div>

            <div className="text-left">
                <span className="font-heading font-bold tracking-tight">
                    {title}
                </span>
                <p className="text-muted-foreground text-xs">{description}</p>
            </div>
        </button>
    );
};
