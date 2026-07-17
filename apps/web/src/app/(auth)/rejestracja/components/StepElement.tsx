import { Check } from 'lucide-react';

import { cn } from '@/lib/cn';

interface StepElementProps {
    stepNumber: number;
    label: string;
    isCurrent: boolean;
    isCompleted: boolean;
}

export const StepElement = ({
    stepNumber,
    label,
    isCurrent,
    isCompleted,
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
        <div role="listitem" className="flex shrink-0 flex-col items-center">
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

            {/* label visible from md up */}
            <span
                className={cn(
                    'mt-2 hidden max-w-30 truncate text-center text-xs font-bold md:block',
                    isCurrent || isCompleted
                        ? 'text-foreground'
                        : 'text-muted-foreground',
                )}
                title={label}
            >
                {label}
            </span>

            {/* a11y: label available on mobile (where the text is hidden) */}
            <span className="sr-only md:hidden">{label}</span>
        </div>
    );
};
