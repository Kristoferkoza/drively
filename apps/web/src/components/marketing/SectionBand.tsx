import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

type SectionBandBackground = 'surface' | 'muted';

interface SectionBandProps {
    /** Full-width background token; adjacent bands should differ. */
    background: SectionBandBackground;
    children: ReactNode;
    id?: string;
    labelledBy?: string;
    /** Extra classes for the inner max-w content container. */
    className?: string;
}

/**
 * A full-bleed section band: the background spans the whole viewport width while
 * the content stays in the shared max-w-7xl column. Stacking bands with
 * different backgrounds keeps adjacent sections visually separated (as on the
 * landing page). Meant for mid-page sections inside the (public) shell, whose
 * padded content column would otherwise put every section on the same
 * background.
 */
export const SectionBand = ({
    background,
    children,
    id,
    labelledBy,
    className,
}: SectionBandProps) => (
    <section
        id={id}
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
