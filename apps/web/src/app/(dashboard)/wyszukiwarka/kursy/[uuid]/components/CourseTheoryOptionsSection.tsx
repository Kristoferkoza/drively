import { CheckCircle2 } from 'lucide-react';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from '@/components/ui/tooltip';

import { cn } from '@/lib/cn';
import type { CourseTheoryMode } from '@/lib/course-theory-options';

import {
    formatCourseTheoryPriceDelta,
    type CourseTheoryOptionChoice,
} from '../lib/course-theory-selection';

interface CourseTheoryOptionsSectionProps {
    options: CourseTheoryOptionChoice[];
    selectedMode: CourseTheoryMode;
    onSelectMode: (mode: CourseTheoryMode) => void;
}

const getTheoryOptionStatus = (option: CourseTheoryOptionChoice): string => {
    if (!option.isAvailable) return 'Niedostępne';
    if (option.priceDelta === 0) return 'W cenie kursu';

    return formatCourseTheoryPriceDelta(option.priceDelta);
};

export const CourseTheoryOptionsSection = ({
    options,
    selectedMode,
    onSelectMode,
}: CourseTheoryOptionsSectionProps) => {
    if (options.length === 0) return null;

    return (
        <Card>
            <CardHeader>
                <CardTitle>Wybierz sposób realizacji teorii</CardTitle>
            </CardHeader>

            <CardContent className="space-y-3">
                {options.map((option) => {
                    const isSelected = option.mode === selectedMode;
                    const optionButton = (
                        <button
                            key={option.mode}
                            type="button"
                            onClick={() => {
                                if (option.isAvailable) {
                                    onSelectMode(option.mode);
                                }
                            }}
                            aria-pressed={isSelected}
                            aria-disabled={!option.isAvailable}
                            className={cn(
                                'focus-visible:focus-ring w-full rounded-lg p-4 text-left transition',
                                option.isAvailable
                                    ? 'bg-muted/30 hover:bg-muted/60'
                                    : 'bg-muted/25 text-muted-foreground opacity-80',
                                isSelected &&
                                    'bg-primary/10 ring-primary hover:bg-primary/10 ring-2',
                            )}
                        >
                            <div className="flex items-center justify-between gap-4">
                                <strong>{option.name}</strong>

                                <div className="flex shrink-0 items-center gap-2">
                                    <span
                                        className={cn(
                                            'font-bold whitespace-nowrap',
                                            !option.isAvailable
                                                ? 'text-danger-text'
                                                : option.priceDelta === 0
                                                  ? 'text-success-text'
                                                  : 'text-primary-text',
                                        )}
                                    >
                                        {getTheoryOptionStatus(option)}
                                    </span>
                                    {isSelected && (
                                        <CheckCircle2
                                            className="text-primary-text size-5 shrink-0"
                                            aria-hidden="true"
                                        />
                                    )}
                                </div>
                            </div>
                        </button>
                    );

                    if (!option.unavailableReason) return optionButton;

                    return (
                        <Tooltip key={option.mode}>
                            <TooltipTrigger asChild>
                                {optionButton}
                            </TooltipTrigger>
                            <TooltipContent>
                                <p className="max-w-xs">
                                    {option.unavailableReason}
                                </p>
                            </TooltipContent>
                        </Tooltip>
                    );
                })}
            </CardContent>
        </Card>
    );
};
