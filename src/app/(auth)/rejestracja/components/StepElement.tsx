import { Check } from 'lucide-react';

import { cn } from '@/lib/cn';

interface StepElementProps {
    stepNumber: number;
    label: string;

    isCurrent: boolean;
    isCompleted: boolean;
    isLast: boolean;
}

export const StepElement = ({
    stepNumber,
    label,
    isCurrent,
    isCompleted,
    isLast,
}: StepElementProps) => {
    const dotClass = cn(
        'flex size-10 items-center justify-center rounded-full text-sm font-bold shadow-sm transition-colors',
        isCompleted && 'bg-primary text-primary-foreground',
        isCurrent &&
            'bg-primary text-primary-foreground ring-4 ring-primary/20',
        !isCompleted && !isCurrent && 'bg-muted text-muted-foreground',
    );

    const stateLabel = isCompleted
        ? 'ukończony'
        : isCurrent
          ? 'bieżący'
          : 'nieukończony';

    return (
        <li className="flex flex-1 items-center">
            <div className="flex flex-col items-center">
                <div
                    className={dotClass}
                    aria-current={isCurrent ? 'step' : undefined}
                    aria-label={`${label} - ${stateLabel}`}
                >
                    {isCompleted ? (
                        <Check className="size-5 shrink-0" aria-hidden="true" />
                    ) : (
                        stepNumber
                    )}
                </div>

                <span
                    className={cn(
                        'mt-2 hidden text-center text-xs font-medium sm:block',
                        isCurrent || isCompleted
                            ? 'text-foreground'
                            : 'text-muted-foreground',
                    )}
                >
                    {label}
                </span>
            </div>

            {!isLast && (
                <div
                    aria-hidden="true"
                    className={cn(
                        'mx-3 h-0.5 flex-1 mb-6',
                        isCompleted ? 'bg-primary' : 'bg-muted',
                    )}
                />
            )}
        </li>
    );
};
