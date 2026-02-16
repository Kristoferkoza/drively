'use client';

import { Check } from 'lucide-react';

import { Badge } from '@/components/ui/badge';

import { cn } from '@/lib/cn';
import { formatPriceWithCurrency } from '@/utils/price';

import type { Course } from '../lib/schemas';

interface CourseRowProps {
    course: Course;
    isSelected: boolean;
    onSelect: () => void;
}

export const CourseRow = ({ course, isSelected, onSelect }: CourseRowProps) => {
    const metaId = `course-meta-${course.uuid}`;
    const priceLabel = formatPriceWithCurrency(course.basePrice);

    return (
        <button
            type="button"
            aria-pressed={isSelected}
            aria-describedby={metaId}
            onClick={onSelect}
            className={cn(
                'focus-ring w-full rounded-xl border-2 p-4 text-left transition',
                isSelected
                    ? 'border-primary bg-primary/5 shadow-sm'
                    : 'border-border bg-card hover:border-primary hover:shadow-sm',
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
                    </div>

                    <div
                        id={metaId}
                        className="text-muted-foreground flex flex-wrap gap-x-3 gap-y-1 text-xs"
                    >
                        <span>{course.theoryHours}h teorii</span>
                        <span>{course.practiceHours}h praktyki</span>
                    </div>
                </div>

                <div className="shrink-0 text-right">
                    <p className="text-primary text-lg font-bold">
                        {priceLabel}
                    </p>

                    <span
                        className={cn(
                            'text-primary mt-1 inline-flex items-center justify-end gap-1',
                            !isSelected && 'sr-only',
                        )}
                    >
                        <Check className="size-4 shrink-0" aria-hidden="true" />
                        <span className="text-xs font-bold">Wybrano</span>
                    </span>
                </div>
            </div>
        </button>
    );
};
