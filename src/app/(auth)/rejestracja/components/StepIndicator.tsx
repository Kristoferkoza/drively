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
}: StepIndicatorProps) => (
    <nav
        aria-label="Postęp rejestracji"
        className="mx-auto mb-6 w-full max-w-md"
    >
        <ol className="flex items-center justify-between">
            {Array.from({ length: totalSteps }, (_, i) => {
                const stepNumber = i + 1;
                const isCompleted = stepNumber < currentStep;
                const isCurrent = stepNumber === currentStep;
                const label = safeGet(labels, i) ?? `Krok ${stepNumber}`;

                return (
                    <StepElement
                        key={`${i}-${label}`}
                        stepNumber={stepNumber}
                        label={label}
                        isCompleted={isCompleted}
                        isCurrent={isCurrent}
                        isLast={i === totalSteps - 1}
                    />
                );
            })}
        </ol>
    </nav>
);
