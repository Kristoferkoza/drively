import { Check } from 'lucide-react';
import { useTranslations } from 'next-intl';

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
    const t = useTranslations('auth.register.stepIndicator');

    const dotClass = cn(
        'flex size-10 items-center justify-center rounded-full text-sm font-bold shadow-sm transition-colors',
        isCompleted && 'bg-primary text-primary-foreground',
        isCurrent &&
            'bg-primary text-primary-foreground ring-4 ring-primary/20',
        !isCompleted && !isCurrent && 'bg-muted text-muted-foreground',
    );

    const stateLabel = isCompleted
        ? t('state.completed')
        : isCurrent
          ? t('state.current')
          : t('state.incomplete');

    return (
        <div role="listitem" className="flex shrink-0 flex-col items-center">
            <div
                className={dotClass}
                aria-current={isCurrent ? 'step' : undefined}
                aria-label={t('stepAriaLabel', { label, state: stateLabel })}
            >
                {isCompleted ? (
                    <Check className="size-5 shrink-0" aria-hidden="true" />
                ) : (
                    stepNumber
                )}
            </div>

            {/* label widoczny od md */}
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

            {/* a11y: label dostępny na mobile (gdzie text jest ukryty) */}
            <span className="sr-only md:hidden">{label}</span>
        </div>
    );
};
