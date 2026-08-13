import type { LucideIcon } from 'lucide-react';

import { SignTile } from '@/components/brand';

import { cn } from '@/lib/cn';

interface FeatureCardProps {
    title: string;
    icon: LucideIcon;
    description: string;
    /** Larger padding and type for a lead card in a feature grid. */
    large?: boolean;
    /** Styling for a dark "ink" band. */
    onInk?: boolean;
    className?: string;
}

/**
 * One benefit/feature tile: a SignTile brand icon, a title and a description.
 * The single card behind every "why us" grid on the logged-out pages, on light
 * surfaces and (with `onInk`) on the dark bands, so the landing, theory-exam and
 * for-schools pages stop hand-rolling the same tile three different ways.
 */
export const FeatureCard = ({
    title,
    icon,
    description,
    large = false,
    onInk = false,
    className,
}: FeatureCardProps) => (
    <div
        className={cn(
            'group relative overflow-hidden rounded-lg border transition-colors',
            onInk
                ? 'border-white/10 bg-white/5 hover:border-white/20 hover:bg-white/[0.07]'
                : 'bg-card border-border hover:border-blue-600',
            large ? 'p-8' : 'p-6',
            className,
        )}
        aria-labelledby={`feature-${title}`}
    >
        <SignTile
            icon={icon}
            variant={onInk ? 'onInk' : 'soft'}
            size={large ? 'lg' : 'md'}
            className={cn(
                'mb-5',
                !onInk &&
                    'transition-colors group-hover:bg-blue-600 group-hover:text-white',
            )}
        />
        <h3
            id={`feature-${title}`}
            className={cn(
                'font-heading mb-2 font-bold',
                onInk ? 'text-white' : 'text-foreground',
                large ? 'text-xl' : 'text-base',
            )}
        >
            {title}
        </h3>
        <p
            className={cn(
                onInk ? 'text-white/60' : 'text-muted-foreground',
                large ? 'text-base' : 'text-sm',
            )}
        >
            {description}
        </p>
    </div>
);
