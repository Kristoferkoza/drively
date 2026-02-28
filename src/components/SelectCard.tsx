import type React from 'react';

import type { LucideIcon } from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';
import { Card, CardContent } from '@/components/ui/card';

import { cn } from '@/lib/cn';

interface SelectCardProps {
    selected: boolean;
    accent: 'primary' | 'secondary';
    title: string;
    description: string;
    icon: LucideIcon;
    onSelect: () => void;

    disabled?: boolean;
    titleSuffix?: React.ReactNode;
}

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
    const ringClass =
        accent === 'primary'
            ? 'border-primary ring-primary/20'
            : 'border-secondary ring-secondary/20';

    const hoverBorderClass =
        accent === 'primary'
            ? 'hover:border-primary/50'
            : 'hover:border-secondary/50';

    const iconSelectedClass =
        accent === 'primary'
            ? 'bg-primary text-primary-foreground'
            : 'bg-secondary text-secondary-foreground';

    const iconDefaultClass =
        accent === 'primary'
            ? 'bg-primary/10 text-primary'
            : 'bg-secondary/10 text-secondary';

    const iconWrapperClass = disabled
        ? 'bg-muted text-muted-foreground'
        : selected
          ? iconSelectedClass
          : iconDefaultClass;

    return (
        <button
            type="button"
            disabled={disabled}
            onClick={disabled ? undefined : onSelect}
            aria-pressed={selected}
            aria-disabled={disabled}
            className={cn('w-full text-left', disabled && 'cursor-not-allowed')}
        >
            <Card
                className={cn(
                    'transition-all',
                    disabled ? 'opacity-60' : 'hover:shadow-md',
                    !disabled &&
                        (selected
                            ? `${ringClass} shadow-md ring-2`
                            : hoverBorderClass),
                )}
            >
                <CardContent className="pt-6">
                    <div className="flex items-start gap-4">
                        <BgIcon
                            icon={icon}
                            size="xl"
                            className={iconWrapperClass}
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
