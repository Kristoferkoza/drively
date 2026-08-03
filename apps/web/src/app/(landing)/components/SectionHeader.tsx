import { SectionEyebrow } from '@/components/brand';

import { cn } from '@/lib/cn';

interface SectionHeaderProps {
    title: string;
    /** Set when a section points at this heading with aria-labelledby. */
    titleId?: string;
    description: string;
    eyebrow?: string;
    align?: 'center' | 'left';
    onInk?: boolean;
    className?: string;
}

export const SectionHeader = ({
    title,
    titleId,
    description,
    eyebrow,
    align = 'center',
    onInk = false,
    className,
}: SectionHeaderProps) => (
    <div
        className={cn(
            align === 'center' ? 'text-center' : 'text-left',
            className,
        )}
    >
        {eyebrow && (
            <div
                className={cn(
                    'mb-5 flex',
                    align === 'center' && 'justify-center',
                )}
            >
                <SectionEyebrow onInk={onInk}>{eyebrow}</SectionEyebrow>
            </div>
        )}
        <h2
            id={titleId}
            className={cn(
                'font-heading mb-4 text-3xl font-bold tracking-tight text-balance md:text-4xl',
                onInk ? 'text-white' : 'text-foreground',
            )}
        >
            {title}
        </h2>
        <p
            className={cn(
                'max-w-2xl text-lg text-pretty',
                align === 'center' ? 'mx-auto' : 'mx-0',
                onInk ? 'text-white/60' : 'text-muted-foreground',
            )}
        >
            {description}
        </p>
    </div>
);
