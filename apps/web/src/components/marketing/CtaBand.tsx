import type { ReactNode } from 'react';

import { Heading } from '@/components/Heading';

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
    // Cancels the (public) layout's bottom padding so the band meets the
    // footer, as it does on landing.
    bleedBottom?: boolean;
}

// The closing band every logged-out page shares: one full-bleed section that
// breaks out of any centered container, driven by copy and an actions slot.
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
            <Heading
                level={2}
                size="lg"
                className="text-balance text-white md:text-4xl"
                id={titleId}
            >
                {title}
            </Heading>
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
