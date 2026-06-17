import { CheckCircle2 } from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { CourseTheoryMode } from '@/lib/course-theory-options';
import { cn } from '@/lib/cn';

import { formatCourseTheoryPriceDelta } from '../lib/course-theory-selection';
import type { CourseTheoryOption } from '../lib/schemas';

interface CourseTheoryOptionsSectionProps {
    options: CourseTheoryOption[];
    selectedMode: CourseTheoryMode;
    theoryHours: number;
    onSelectMode: (mode: CourseTheoryMode) => void;
}

export const CourseTheoryOptionsSection = ({
    options,
    selectedMode,
    theoryHours,
    onSelectMode,
}: CourseTheoryOptionsSectionProps) => {
    if (options.length === 0) return null;

    const isPracticeOnly = theoryHours <= 0;

    return (
        <Card>
            <CardHeader>
                <CardTitle>Wybierz sposób realizacji teorii</CardTitle>
                {isPracticeOnly && (
                    <p className="text-muted-foreground text-sm">
                        Wybrany wariant nie obejmuje teorii, dlatego opcja
                        „brak teorii” jest ustawiona automatycznie.
                    </p>
                )}
            </CardHeader>

            <CardContent className="grid gap-3 sm:grid-cols-2">
                {options.map((option) => {
                    const isSelected = option.mode === selectedMode;

                    return (
                        <button
                            key={option.mode}
                            type="button"
                            onClick={() => onSelectMode(option.mode)}
                            aria-pressed={isSelected}
                            disabled={isPracticeOnly}
                            className={cn(
                                'focus-ring w-full rounded-2xl p-4 text-left transition disabled:cursor-not-allowed disabled:opacity-70',
                                isSelected
                                    ? 'bg-primary/10 ring-primary ring-2'
                                    : 'bg-muted/30 hover:bg-muted/60',
                            )}
                        >
                            <div className="flex items-start justify-between gap-4">
                                <div className="min-w-0 space-y-1">
                                    <strong>{option.name}</strong>
                                    {option.description && (
                                        <p className="text-muted-foreground text-sm">
                                            {option.description}
                                        </p>
                                    )}
                                </div>

                                <div className="flex shrink-0 items-center gap-2">
                                    <span
                                        className={cn(
                                            'font-bold whitespace-nowrap',
                                            option.priceDelta === 0
                                                ? 'text-green-600'
                                                : 'text-primary',
                                        )}
                                    >
                                        {formatCourseTheoryPriceDelta(
                                            option.priceDelta,
                                        )}
                                    </span>
                                    {isSelected && (
                                        <CheckCircle2
                                            className="text-primary size-5 shrink-0"
                                            aria-hidden="true"
                                        />
                                    )}
                                </div>
                            </div>
                        </button>
                    );
                })}
            </CardContent>
        </Card>
    );
};
