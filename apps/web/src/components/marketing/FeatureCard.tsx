import type { LucideIcon } from 'lucide-react';

import { Heading } from '@/components/Heading';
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

// The one tile behind every "why us" grid, on light surfaces and, with
// `onInk`, on the dark bands.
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
        <Heading
            level={3}
            size={large ? 'lg' : 'md'}
            id={`feature-${title}`}
            className={cn('mb-2', onInk && 'text-white')}
        >
            {title}
        </Heading>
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
