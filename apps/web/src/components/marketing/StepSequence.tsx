import type { LucideIcon } from 'lucide-react';

import { SignTile } from '@/components/brand';

import { cn } from '@/lib/cn';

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
 * A divided row of numbered steps. It owns the wrapper (grid + dividers,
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
            <li
                key={title}
                aria-label={`Krok ${index + 1}: ${title}`}
                className="relative px-8 py-10 lg:px-10"
            >
                <span
                    className="font-heading text-info-text/15 pointer-events-none absolute top-6 right-6 text-6xl leading-none font-bold select-none"
                    aria-hidden="true"
                >
                    {String(index + 1).padStart(2, '0')}
                </span>
                <SignTile
                    icon={icon}
                    variant="solid"
                    size="lg"
                    className="mb-5"
                />
                <h3 className="font-heading text-foreground mb-2 text-lg font-bold">
                    {title}
                </h3>
                <p className="text-muted-foreground text-sm">{description}</p>
            </li>
        ))}
    </ol>
);
