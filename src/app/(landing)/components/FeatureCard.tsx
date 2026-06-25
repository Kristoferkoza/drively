import type { LucideIcon } from 'lucide-react';

import { SignTile } from '@/components/brand';

import { cn } from '@/lib/cn';

interface FeatureCardProps {
    title: string;
    icon: LucideIcon;
    description: string;
    large?: boolean;
}

export const FeatureCard = ({
    title,
    icon,
    description,
    large = false,
}: FeatureCardProps) => (
    <div
        className={cn(
            'group bg-card border-border relative overflow-hidden rounded-2xl border transition-all duration-200',
            'hover:shadow-card-hover hover:-translate-y-0.5 hover:border-blue-600/30 motion-reduce:hover:translate-y-0',
            large ? 'p-8' : 'p-6',
        )}
        aria-labelledby={`feature-${title}`}
    >
        <SignTile
            icon={icon}
            variant="soft"
            size={large ? 'lg' : 'md'}
            className="mb-5 transition-colors group-hover:bg-blue-600 group-hover:text-white"
        />
        <h3
            id={`feature-${title}`}
            className={cn(
                'font-archivo text-foreground mb-2 font-bold',
                large ? 'text-xl' : 'text-base',
            )}
        >
            {title}
        </h3>
        <p
            className={cn(
                'text-muted-foreground',
                large ? 'text-base' : 'text-sm',
            )}
        >
            {description}
        </p>
    </div>
);
