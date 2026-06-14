import { CheckCircle2 } from 'lucide-react';

import { Badge } from '@/components/ui/badge';

import { cn } from '@/lib/cn';
import { getCourseVariantTypeLabel } from '@/lib/course-variants';
import { formatMoney } from '@/lib/formatters/money';

import type { CourseVariant } from '../lib/schemas';

interface CourseVariantCardProps {
    isSelected: boolean;
    onSelect: () => void;
    variant: CourseVariant;
}

export const CourseVariantCard = ({
    isSelected,
    onSelect,
    variant,
}: CourseVariantCardProps) => (
    <button
        type="button"
        onClick={onSelect}
        aria-pressed={isSelected}
        className={cn(
            'focus-ring w-full rounded-2xl p-4 text-left transition',
            isSelected
                ? 'bg-primary/10 ring-primary ring-2'
                : 'bg-muted/30 hover:bg-muted/60',
        )}
    >
        <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                    <strong>{variant.name}</strong>
                    {variant.isDefault && (
                        <Badge showIcon={false}>Domyślny</Badge>
                    )}
                </div>
                <p className="text-muted-foreground text-sm">
                    {getCourseVariantTypeLabel(variant.variantType)}
                </p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
                <span className="text-primary font-bold whitespace-nowrap">
                    {formatMoney(variant.price)}
                </span>
                {isSelected && (
                    <CheckCircle2
                        className="text-primary size-5 shrink-0"
                        aria-hidden="true"
                    />
                )}
            </div>
        </div>

        <div className="text-muted-foreground mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm">
            <span>{variant.theoryHours}h teorii</span>
            <span>{variant.practiceHours}h praktyki</span>
        </div>

        {variant.description && (
            <p className="text-muted-foreground mt-3 text-sm">
                {variant.description}
            </p>
        )}
    </button>
);
