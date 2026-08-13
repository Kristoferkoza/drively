import type { ReactNode } from 'react';

import { SectionEyebrow } from '@/components/brand';

import { cn } from '@/lib/cn';

interface PageHeroProps {
    /** Uppercase lane-marking label above the title. */
    eyebrow: ReactNode;
    title: ReactNode;
    lede: ReactNode;
    /** Primary/secondary CTA row rendered under the lede. */
    actions?: ReactNode;
    /** A note or trust-point list below the actions. */
    footnote?: ReactNode;
    /** Right-column illustration (e.g. the exam preview). Two-column when set. */
    preview?: ReactNode;
    /**
     * Cancel the ambient top padding of the (public) layout so the band sits
     * flush under the navbar. The (public) route group wraps its pages in `py-8`
     * (see (public)/layout.tsx); landing renders the shell directly with no
     * padding and must NOT set this.
     */
    bleedTop?: boolean;
    /** Disable the entrance animation (on by default, always reduced-motion-safe). */
    noAnimation?: boolean;
}

/**
 * The single top-of-page band for every logged-out marketing page. A full-bleed
 * `bg-sky` section that breaks out of any centered container, so landing, the
 * theory-exam page, the school search and the for-schools page all open with the
 * same eyebrow, heading scale, padding and (optional) illustration instead of
 * four hand-built tops. The full-bleed and the padding-cancel live here once, so
 * pages stop re-deriving the `w-screen -translate-x-1/2 -mt-8` breakout by hand.
 */
export const PageHero = ({
    eyebrow,
    title,
    lede,
    actions,
    footnote,
    preview,
    bleedTop = false,
    noAnimation = false,
}: PageHeroProps) => {
    const animate = (delay?: string) =>
        noAnimation ? undefined : `animate-landing-in${delay ?? ''}`;

    return (
        <section
            className={cn(
                'bg-sky relative left-1/2 w-screen -translate-x-1/2',
                bleedTop && '-mt-8',
            )}
        >
            <div
                className={cn(
                    'mx-auto grid max-w-7xl gap-10 px-4 py-8 sm:px-10 sm:py-10 lg:px-16 lg:py-12',
                    preview &&
                        'lg:grid-cols-[minmax(0,1fr)_420px] lg:items-center lg:gap-16',
                )}
            >
                <div className={cn('space-y-7', !preview && 'max-w-3xl')}>
                    <div className={animate()}>
                        <SectionEyebrow>{eyebrow}</SectionEyebrow>
                    </div>

                    <div className={cn('space-y-5', animate('-d1'))}>
                        <h1 className="font-heading text-foreground text-4xl font-bold tracking-tight text-balance md:text-5xl">
                            {title}
                        </h1>
                        <p className="text-muted-foreground max-w-xl text-lg text-pretty">
                            {lede}
                        </p>
                    </div>

                    {actions && (
                        <div
                            className={cn(
                                'flex flex-col gap-3 sm:flex-row',
                                animate('-d2'),
                            )}
                        >
                            {actions}
                        </div>
                    )}

                    {footnote && (
                        <div className={animate('-d3')}>{footnote}</div>
                    )}
                </div>

                {preview && (
                    <div
                        className={cn(
                            'justify-self-center lg:justify-self-end',
                            animate('-d2'),
                        )}
                    >
                        {preview}
                    </div>
                )}
            </div>
        </section>
    );
};
