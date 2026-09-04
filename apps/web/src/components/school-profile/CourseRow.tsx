'use client';

import { Check, Lock } from 'lucide-react';

import { IconText } from '@/components/IconText';
import type { Course } from '@/components/school-profile/schemas';
import type { SchoolSearchCapabilities } from '@/components/school-search/capabilities';
import { Badge } from '@/components/ui/badge';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';

import { cn } from '@/lib/cn';
import { getCourseVariantTypeLabel } from '@/lib/course-variants';
import { formatMoney } from '@/lib/formatters/money';
import { trackFunnelEvent } from '@/lib/funnel/track';

import { resolveCourseAvailability } from './course-availability';

interface CourseRowProps {
    course: Course;
    capabilities: SchoolSearchCapabilities;
    /**
     * Whose offer this is. Required, not optional: the step used to be sent
     * without it, so every `OFFER_OPENED` row landed with `school=None` and no
     * school could see the step in its own funnel (L26-FUNNEL-02).
     */
    schoolUuid: string;
    isSelected: boolean;
    onSelect: () => void;
}

export const CourseRow = ({
    course,
    capabilities,
    schoolUuid,
    isSelected,
    onSelect,
}: CourseRowProps) => {
    const metaId = `course-meta-${course.uuid}`;
    const priceLabel = formatMoney(course.basePrice);
    const { isDisabled: disabled, reason: unavailableReason } =
        resolveCourseAvailability(course.requirements, capabilities);

    const row = (
        <button
            type="button"
            aria-pressed={isSelected}
            aria-describedby={metaId}
            aria-disabled={disabled}
            onClick={() => {
                if (disabled) return;
                // Selecting an offer is the step where the learner stops
                // browsing and starts buying, which is the drop-off the funnel
                // is built to find.
                trackFunnelEvent('OFFER_OPENED', {
                    schoolUuid,
                    category: course.category,
                });
                onSelect();
            }}
            className={cn(
                'focus-visible:focus-ring w-full rounded-md border-2 p-4 text-left transition',
                isSelected
                    ? 'border-primary bg-primary/5'
                    : 'border-border bg-card hover:border-primary',
                disabled &&
                    'hover:border-border cursor-not-allowed opacity-60 hover:shadow-none',
            )}
        >
            <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                        <span className="text-foreground font-bold">
                            Kurs kategorii {course.category}
                        </span>

                        <Badge
                            variant={isSelected ? 'secondary' : 'default'}
                            showIcon={false}
                        >
                            Kat. {course.category}
                        </Badge>

                        {course.installmentsAvailable && (
                            <Badge variant="success">Raty dostępne</Badge>
                        )}

                        {disabled && (
                            <Badge variant="warning" icon={Lock}>
                                Niedostępny
                            </Badge>
                        )}
                    </div>

                    <div
                        id={metaId}
                        className="text-muted-foreground flex flex-wrap gap-x-3 gap-y-1 text-xs"
                    >
                        <span>{course.theoryHours} godz. teorii</span>
                        <span>{course.practiceHours} godz. praktyki</span>
                    </div>

                    {course.variants.length > 0 && (
                        <div className="space-y-1">
                            {course.variants.slice(0, 4).map((variant) => (
                                <div
                                    key={variant.uuid}
                                    className="text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-1 text-xs"
                                >
                                    <span className="text-foreground font-bold">
                                        {getCourseVariantTypeLabel(
                                            variant.variantType,
                                        )}
                                    </span>
                                    <span>{formatMoney(variant.price)}</span>
                                    <span>
                                        {variant.theoryHours} godz. teorii ·{' '}
                                        {variant.practiceHours} godz. praktyki
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}

                    {unavailableReason && (
                        <p className="text-muted-foreground text-xs">
                            {unavailableReason}
                        </p>
                    )}
                </div>

                <div className="shrink-0 text-right">
                    <p className="text-primary-text text-lg font-bold">
                        {priceLabel}
                    </p>

                    <IconText
                        as="span"
                        icon={Check}
                        size="sm"
                        iconTone="primary"
                        className={cn(
                            'text-primary-text mt-1 justify-end',
                            !isSelected && 'sr-only',
                        )}
                        textClassName="text-xs font-bold"
                        childrenAsText
                    >
                        Wybrano
                    </IconText>
                </div>
            </div>
        </button>
    );

    if (!disabled || !unavailableReason) return row;

    return (
        <Tooltip>
            <TooltipTrigger asChild>{row}</TooltipTrigger>

            <TooltipContent className="max-w-xs">
                <p>{unavailableReason}</p>
            </TooltipContent>
        </Tooltip>
    );
};
