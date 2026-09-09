import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

type SectionBandBackground = 'surface' | 'muted';

interface SectionBandProps {
    /** Full-width background token; adjacent bands should differ. */
    background: SectionBandBackground;
    children: ReactNode;
    labelledBy?: string;
    /** Extra classes for the inner max-w content container. */
    className?: string;
}

// A full-bleed section band: the background spans the viewport while the
// content stays in the shared column. Stacking bands with different backgrounds
// keeps adjacent sections separated, which is what the padded content column of
// the public shell would otherwise flatten.
export const SectionBand = ({
    background,
    children,
    labelledBy,
    className,
}: SectionBandProps) => (
    <section
        aria-labelledby={labelledBy}
        className={cn(
            'relative left-1/2 w-screen -translate-x-1/2',
            background === 'muted' ? 'bg-muted' : 'bg-surface',
        )}
    >
        <div
            className={cn(
                'mx-auto max-w-7xl px-4 py-16 sm:px-10 sm:py-20 lg:px-16',
                className,
            )}
        >
            {children}
        </div>
    </section>
);
