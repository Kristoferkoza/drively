import type { LucideIcon } from 'lucide-react';

import { cn } from '@/lib/cn';

import { StepCard } from './StepCard';

interface SequenceStep {
    icon: LucideIcon;
    title: string;
    description: string;
}

interface StepSequenceProps {
    steps: SequenceStep[];
    className?: string;
}

/**
 * A divided row of numbered StepCards. It owns the wrapper (grid + dividers,
 * ordinals derived from position) so the "how it works" sequence looks the same
 * on every logged-out page. Steps are separated by dividers only, with no outer
 * frame, and each page keeps its own layout via className instead of re-deriving
 * the grid and drifting.
 */
export const StepSequence = ({ steps, className }: StepSequenceProps) => (
    <ol
        className={cn(
            'divide-border grid grid-cols-1 divide-y md:grid-cols-3 md:divide-x md:divide-y-0',
            className,
        )}
    >
        {steps.map(({ icon, title, description }, index) => (
            <li key={title} aria-label={`Krok ${index + 1}: ${title}`}>
                <StepCard
                    stepNumber={String(index + 1).padStart(2, '0')}
                    icon={icon}
                    title={title}
                    description={description}
                />
            </li>
        ))}
    </ol>
);
