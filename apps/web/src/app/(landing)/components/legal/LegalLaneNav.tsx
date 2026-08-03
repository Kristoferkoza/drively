'use client';

import { cn } from '@/lib/cn';

import type { LegalSectionData } from './legal-types';

interface LegalLaneNavProps {
    sections: LegalSectionData[];
    activeId: string | null;
}

/**
 * The document's signature: a road "lane" you drive down as you read. A dashed
 * lane-marking line runs through a column of §stops; the scroll-spy fills the
 * stop you're currently passing, so the table of contents doubles as a position
 * indicator along the route.
 */
export const LegalLaneNav = ({ sections, activeId }: LegalLaneNavProps) => (
    <nav aria-label="Spis treści dokumentu">
        <p className="font-heading text-muted-foreground mb-5 text-xs font-bold tracking-[0.22em] uppercase">
            Na tej stronie
        </p>

        <ol className="relative">
            {/* The lane marking - a dashed line threaded through the stops. */}
            <span
                aria-hidden="true"
                className="border-border absolute top-3 bottom-3 left-1.5 border-l-2 border-dashed"
            />

            {sections.map((section) => {
                const isActive = section.id === activeId;

                return (
                    <li key={section.id} className="relative">
                        <a
                            href={`#${section.id}`}
                            aria-current={isActive ? 'true' : undefined}
                            className={cn(
                                'focus-visible:focus-ring group flex items-start gap-3 rounded-md py-1.5 pr-2 text-sm transition-colors',
                                isActive
                                    ? 'text-foreground'
                                    : 'text-muted-foreground hover:text-foreground',
                            )}
                        >
                            {/* Stop marker - fills when you're passing it. */}
                            <span
                                aria-hidden="true"
                                className={cn(
                                    'bg-background relative z-10 mt-1 size-3.5 shrink-0 rounded-full border-2 transition-colors',
                                    isActive
                                        ? 'border-info-text bg-info-text'
                                        : 'border-border group-hover:border-info-text',
                                )}
                            />

                            <span className="min-w-0">
                                <span
                                    className={cn(
                                        'font-heading mr-1.5 font-bold tabular-nums',
                                        isActive
                                            ? 'text-info-text'
                                            : 'text-muted-foreground',
                                    )}
                                >
                                    §{section.no}
                                </span>
                                {section.title}
                            </span>
                        </a>
                    </li>
                );
            })}
        </ol>
    </nav>
);
