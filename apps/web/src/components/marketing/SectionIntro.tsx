import { SectionEyebrow } from '@/components/brand';

import { cn } from '@/lib/cn';

interface SectionIntroProps {
    title: string;
    /** Set when a section points at this heading with aria-labelledby. */
    titleId?: string;
    description?: string;
    eyebrow?: string;
    align?: 'center' | 'left';
    onInk?: boolean;
    className?: string;
}

/**
 * The eyebrow + heading + description block that opens a marketing section. One
 * component so every logged-out section shares the same eyebrow style, heading
 * scale and rhythm instead of hand-copying the trio. (Named apart from the
 * dashboard-only `components/SectionHeader`, which is an unrelated label.)
 */
export const SectionIntro = ({
    title,
    titleId,
    description,
    eyebrow,
    align = 'center',
    onInk = false,
    className,
}: SectionIntroProps) => (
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
                'font-heading text-3xl font-bold tracking-tight text-balance md:text-4xl',
                description ? 'mb-4' : 'mb-0',
                onInk ? 'text-white' : 'text-foreground',
            )}
        >
            {title}
        </h2>
        {description && (
            <p
                className={cn(
                    'max-w-2xl text-lg text-pretty',
                    align === 'center' ? 'mx-auto' : 'mx-0',
                    onInk ? 'text-white/60' : 'text-muted-foreground',
                )}
            >
                {description}
            </p>
        )}
    </div>
);
