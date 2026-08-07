import {
    forwardRef,
    type ComponentPropsWithoutRef,
    type ReactNode,
} from 'react';

import type { LucideIcon } from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';
import { Card, CardContent } from '@/components/ui/card';

import { cn } from '@/lib/cn';

interface SelectCardOwnProps {
    selected: boolean;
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

const ACCENT = {
    ring: 'border-blue-600 ring-blue-600/20',
    hover: 'hover:border-blue-600/50',
    iconDefault: 'bg-blue-600/10 text-info-text',
    iconSelected: 'bg-blue-600 text-white',
};

export const SelectCard = forwardRef<HTMLButtonElement, SelectCardProps>(
    (
        {
            selected,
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
        const isUnavailable = disabled || focusableDisabled;

        const iconClassName = isUnavailable
            ? 'bg-muted text-muted-foreground'
            : selected
              ? ACCENT.iconSelected
              : ACCENT.iconDefault;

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
                    'focus-visible:focus-ring w-full rounded-md text-left',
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
                              ? `${ACCENT.ring} ring-2`
                              : `${ACCENT.hover} `,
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
