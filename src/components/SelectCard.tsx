import type { ReactNode } from 'react';

import type { LucideIcon } from 'lucide-react';

import type { BgIconColor } from '@/components/BgIcon';
import { BgIcon } from '@/components/BgIcon';
import { Card, CardContent } from '@/components/ui/card';

import { cn } from '@/lib/cn';
import { safeGet } from '@/utils/safeGet';

interface SelectCardProps {
    selected: boolean;
    accent: BgIconColor;
    title: string;
    description: string;
    icon: LucideIcon;
    onSelect: () => void;
    disabled?: boolean;
    titleSuffix?: ReactNode;
}

const accentStyles: Record<
    BgIconColor,
    {
        ring: string;
        hover: string;
    }
> = {
    white: {
        ring: 'border-white ring-white/20',
        hover: 'hover:border-white/50',
    },
    gray: {
        ring: 'border-gray-900 ring-gray-900/20',
        hover: 'hover:border-gray-900/30',
    },
    blue: {
        ring: 'border-blue-600 ring-blue-600/20',
        hover: 'hover:border-blue-600/50',
    },
    purple: {
        ring: 'border-purple-700 ring-purple-700/20',
        hover: 'hover:border-purple-700/50',
    },
    green: {
        ring: 'border-green-600 ring-green-600/20',
        hover: 'hover:border-green-600/50',
    },
    yellow: {
        ring: 'border-yellow-500 ring-yellow-500/20',
        hover: 'hover:border-yellow-500/50',
    },
    red: {
        ring: 'border-red-600 ring-red-600/20',
        hover: 'hover:border-red-600/50',
    },
};

export const SelectCard = ({
    selected,
    accent,
    title,
    description,
    icon,
    onSelect,
    disabled = false,
    titleSuffix,
}: SelectCardProps) => {
    const styles = safeGet(accentStyles, accent);
    if (!styles) return null; // should never happen

    return (
        <button
            type="button"
            disabled={disabled}
            onClick={disabled ? undefined : onSelect}
            aria-pressed={selected}
            className={cn(
                'focus-visible:ring-ring w-full rounded-xl text-left focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none',
                disabled && 'cursor-not-allowed',
            )}
        >
            <Card
                className={cn(
                    'transition-all',
                    disabled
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
                            color={disabled ? 'gray' : accent}
                            size="xl"
                            iconClassName="text-current"
                        />

                        <div className="flex-1 space-y-1">
                            <div className="flex items-center gap-2">
                                <h3 className="text-lg font-bold">{title}</h3>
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
};
