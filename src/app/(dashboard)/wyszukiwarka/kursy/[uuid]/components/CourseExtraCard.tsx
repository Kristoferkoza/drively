import { Check, Plus } from 'lucide-react';

import { cn } from '@/lib/cn';
import { formatMoney } from '@/lib/formatters/money';

import type { CourseExtra } from '../lib/schemas';

interface CourseExtraCardProps {
    extra: CourseExtra;
    isSelected: boolean;
    onToggle: () => void;
}

export const CourseExtraCard = ({
    extra,
    isSelected,
    onToggle,
}: CourseExtraCardProps) => (
    <button
        type="button"
        onClick={onToggle}
        aria-pressed={isSelected}
        className={cn(
            'focus-ring w-full rounded-2xl border p-4 text-left transition',
            isSelected
                ? 'border-primary bg-primary/5'
                : 'border-border hover:border-primary/50 hover:bg-muted/30',
        )}
    >
        <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
                <strong>{extra.name}</strong>
                <p className="text-muted-foreground text-sm">
                    {extra.description}
                </p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
                <span className="text-primary font-bold whitespace-nowrap">
                    +{formatMoney(extra.price)}
                </span>

                <div
                    className={cn(
                        'flex size-6 items-center justify-center rounded-full transition-colors',
                        isSelected
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-muted text-muted-foreground',
                    )}
                    aria-hidden="true"
                >
                    {isSelected ? (
                        <Check className="size-4 shrink-0" aria-hidden="true" />
                    ) : (
                        <Plus className="size-4 shrink-0" aria-hidden="true" />
                    )}
                </div>
            </div>
        </div>
    </button>
);
