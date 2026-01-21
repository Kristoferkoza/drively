import type { LucideIcon } from 'lucide-react';

import { Card, CardContent } from '@/components/ui/card';

import { cn } from '@/lib/cn';

interface SelectCardProps {
    selected: boolean;
    accent: 'primary' | 'secondary';
    title: string;
    description: string;
    Icon: LucideIcon;
    onSelect: () => void;
}

export const SelectCard = ({
    selected,
    accent,
    title,
    description,
    Icon,
    onSelect,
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
                        <div
                            className={cn(
                                'flex size-12 shrink-0 items-center justify-center rounded-xl transition-colors',
                                selected ? iconSelectedClass : iconDefaultClass,
                            )}
                        >
                            <Icon className="size-6" aria-hidden="true" />
                        </div>

                        <div className="flex-1 space-y-1">
                            <h3 className="text-foreground text-lg font-bold">
                                {title}
                            </h3>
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
