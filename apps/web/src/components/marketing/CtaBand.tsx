import type { ReactNode } from 'react';

import { cn } from '@/lib/cn';

interface CtaBandProps {
    title: string;
    /** Set when the section is labelled by this heading. */
    titleId?: string;
    description: string;
    /** One or two buttons, already styled for the solid blue band. */
    actions: ReactNode;
    /** Small reassurance line under the actions. */
    footnote?: string;
    /**
     * Cancel the (public) layout's bottom padding so the band meets the footer,
     * the way it already does on landing. Set on pages inside (public)/layout.
     */
    bleedBottom?: boolean;
}

/**
 * The closing conversion band shared by the logged-out pages: one full-bleed
 * solid-blue section that breaks out of any centered container. Landing and the
 * theory-exam page used to close with two unrelated bands (full-bleed vs boxed);
 * this is the single one, driven by copy and an actions slot.
 */
export const CtaBand = ({
    title,
    titleId,
    description,
    actions,
    footnote,
    bleedBottom = false,
}: CtaBandProps) => (
    <section
        aria-labelledby={titleId}
        className={cn(
            'relative left-1/2 w-screen -translate-x-1/2 bg-blue-600 px-4 py-24 sm:px-10 lg:px-16',
            bleedBottom && '-mb-8',
        )}
    >
        <div className="mx-auto flex max-w-2xl flex-col items-center text-center">
            <h2
                id={titleId}
                className="font-heading text-3xl font-bold tracking-tight text-balance text-white md:text-4xl"
            >
                {title}
            </h2>
            <p className="mt-5 text-lg text-pretty text-white/80">
                {description}
            </p>
            <div className="mt-10 flex flex-col gap-3 sm:flex-row">
                {actions}
            </div>
            {footnote && (
                <p className="mt-5 text-sm text-white/60">{footnote}</p>
            )}
        </div>
    </section>
);
