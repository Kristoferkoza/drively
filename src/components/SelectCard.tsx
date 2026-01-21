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

    titleSuffix?: React.ReactNode;
}

export const SelectCard = ({
    selected,
    accent,
    title,
    description,
    icon,
    onSelect,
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

    const iconWrapperClass = selected ? iconSelectedClass : iconDefaultClass;

    return (
        <button
            type="button"
            onClick={onSelect}
            aria-pressed={selected}
            className="w-full text-left"
        >
            <Card
                className={cn(
                    'transition-all hover:shadow-md',
                    selected
                        ? `${ringClass} shadow-md ring-2`
                        : hoverBorderClass,
                )}
            >
                <CardContent className="p-5">
                    <div className="flex items-start gap-4">
                        <BgIcon
                            icon={icon}
                            size="xl"
                            className={iconWrapperClass}
                            iconClassName="text-current"
                        />

                        <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-center gap-2">
                                <h3 className="text-foreground text-lg font-bold">
                                    {title}
                                </h3>
                                {titleSuffix}
                            </div>

                            <p className="text-muted-foreground truncate text-sm">
                                {description}
                            </p>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </button>
    );
};
