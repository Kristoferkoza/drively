import {
    forwardRef,
    type ComponentPropsWithoutRef,
    type ReactNode,
} from 'react';

import type { LucideIcon } from 'lucide-react';

import type { BgIconColor } from '@/components/BgIcon';
import { BgIcon } from '@/components/BgIcon';
import { Card, CardContent } from '@/components/ui/card';

import { cn } from '@/lib/cn';
import { safeGet } from '@/utils/safeGet';

interface SelectCardOwnProps {
    selected: boolean;
    accent: BgIconColor;
    title: string;
    description: string;
    icon: LucideIcon;
    onSelect?: () => void;
    disabled?: boolean;
    /**
     * Keeps a disabled-looking card focusable, for example when it acts as a
     * tooltip trigger explaining why the option is unavailable.
     */
    focusableDisabled?: boolean;
    ariaLabel?: string;
    titleSuffix?: ReactNode;
}

type SelectCardProps = SelectCardOwnProps &
    Omit<
        ComponentPropsWithoutRef<'button'>,
        | 'aria-label'
        | 'aria-pressed'
        | 'children'
        | 'disabled'
        | 'onClick'
        | 'type'
    >;

const accentStyles: Record<
    BgIconColor,
    {
        ring: string;
        hover: string;
        iconDefault: string;
        iconSelected: string;
    }
> = {
    white: {
        ring: 'border-white ring-white/20',
        hover: 'hover:border-white/50',
        iconDefault: 'bg-white/10 text-white',
        iconSelected: 'bg-white text-black',
    },
    gray: {
        ring: 'border-gray-900 ring-gray-900/20',
        hover: 'hover:border-gray-900/30',
        iconDefault: 'bg-gray-900/10 text-gray-900',
        iconSelected: 'bg-gray-900 text-white',
    },
    blue: {
        ring: 'border-blue-600 ring-blue-600/20',
        hover: 'hover:border-blue-600/50',
        iconDefault: 'bg-blue-600/10 text-blue-600',
        iconSelected: 'bg-blue-600 text-white',
    },
    purple: {
        ring: 'border-purple-700 ring-purple-700/20',
        hover: 'hover:border-purple-700/50',
        iconDefault: 'bg-purple-700/10 text-purple-700',
        iconSelected: 'bg-purple-700 text-white',
    },
    green: {
        ring: 'border-green-600 ring-green-600/20',
        hover: 'hover:border-green-600/50',
        iconDefault: 'bg-green-600/10 text-green-600',
        iconSelected: 'bg-green-600 text-white',
    },
    yellow: {
        ring: 'border-yellow-500 ring-yellow-500/20',
        hover: 'hover:border-yellow-500/50',
        iconDefault: 'bg-yellow-500/10 text-yellow-600',
        iconSelected: 'bg-yellow-500 text-yellow-950',
    },
    red: {
        ring: 'border-red-600 ring-red-600/20',
        hover: 'hover:border-red-600/50',
        iconDefault: 'bg-red-600/10 text-red-600',
        iconSelected: 'bg-red-600 text-white',
    },
};

export const SelectCard = forwardRef<HTMLButtonElement, SelectCardProps>(
    (
        {
            selected,
            accent,
            title,
            description,
            icon,
            onSelect,
            disabled = false,
            focusableDisabled = false,
            ariaLabel,
            titleSuffix,
            className,
            ...props
        },
        ref,
    ) => {
        const styles = safeGet(accentStyles, accent);
        if (!styles) return null;

        const isUnavailable = disabled || focusableDisabled;

        const iconClassName = isUnavailable
            ? 'bg-muted text-muted-foreground'
            : selected
              ? styles.iconSelected
              : styles.iconDefault;

        return (
            <button
                ref={ref}
                type="button"
                disabled={disabled && !focusableDisabled}
                onClick={isUnavailable ? undefined : onSelect}
                aria-pressed={isUnavailable ? undefined : selected}
                aria-disabled={isUnavailable}
                aria-label={ariaLabel}
                className={cn(
                    'focus-ring w-full rounded-xl text-left',
                    isUnavailable && 'cursor-not-allowed',
                    className,
                )}
                {...props}
            >
                <Card
                    className={cn(
                        'transition-all',
                        isUnavailable
                            ? 'opacity-60'
                            : selected
                              ? `${styles.ring} shadow-md ring-2`
                              : `${styles.hover} hover:shadow-md`,
                    )}
                >
                    <CardContent className="pt-6">
                        <div className="flex items-start gap-4">
                            <BgIcon
                                icon={icon}
                                size="xl"
                                className={iconClassName}
                                iconClassName="text-current"
                            />

                            <div className="flex-1 space-y-1">
                                <div className="flex items-center gap-2">
                                    <h3 className="text-lg font-bold">
                                        {title}
                                    </h3>
                                    {titleSuffix}
                                </div>

                                <p className="text-muted-foreground text-sm">
                                    {description}
                                </p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </button>
        );
    },
);

SelectCard.displayName = 'SelectCard';
