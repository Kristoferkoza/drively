import { Fragment } from 'react';

import { useTranslations } from 'next-intl';

import { cn } from '@/lib/cn';
import { safeGet } from '@/utils/safeGet';

import { StepElement } from './StepElement';

interface StepIndicatorProps {
    currentStep: number;
    totalSteps: number;
    labels: string[];
}

export const StepIndicator = ({
    currentStep,
    totalSteps,
    labels,
}: StepIndicatorProps) => {
    const t = useTranslations('auth.register.stepIndicator');

    return (
        <nav aria-label={t('ariaLabel')} className="mx-auto mb-6 w-full">
            <div role="list" className="flex w-full items-center">
                {Array.from({ length: totalSteps }, (_, i) => {
                    const stepNumber = i + 1;
                    const isCompleted = stepNumber < currentStep;
                    const isCurrent = stepNumber === currentStep;
                    const isLast = i === totalSteps - 1;

                    const label =
                        safeGet(labels, i) ??
                        t('stepFallback', { number: stepNumber });

                    return (
                        <Fragment key={stepNumber}>
                            <StepElement
                                stepNumber={stepNumber}
                                label={label}
                                isCompleted={isCompleted}
                                isCurrent={isCurrent}
                            />

                            {!isLast && (
                                <div
                                    aria-hidden="true"
                                    role="presentation"
                                    className={cn(
                                        'mx-3 h-0.5 flex-1 md:mb-6',
                                        isCompleted ? 'bg-primary' : 'bg-muted',
                                    )}
                                />
                            )}
                        </Fragment>
                    );
                })}
            </div>
        </nav>
    );
};
