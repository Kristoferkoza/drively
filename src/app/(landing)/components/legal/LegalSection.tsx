import { cn } from '@/lib/cn';

import type { LegalSectionData } from './legal-types';

/**
 * One §clause: a large blue paragraph marker (Archivo) next to the heading,
 * then the body rendered through a consistent prose treatment so individual
 * content files only need to supply semantic JSX.
 */
export const LegalSection = ({ section }: { section: LegalSectionData }) => (
    <section id={section.id} className="scroll-mt-8">
        <div className="flex items-baseline gap-3">
            <span className="font-archivo text-info-text text-2xl font-bold tracking-tight tabular-nums">
                §{section.no}
            </span>
            <h2 className="font-archivo text-xl font-bold tracking-tight sm:text-2xl">
                {section.title}
            </h2>
        </div>

        <div
            className={cn(
                'text-foreground mt-4 space-y-4 text-[0.95rem] leading-[1.75]',
                '[&_a]:text-info-text [&_a]:font-bold [&_a]:underline [&_a]:underline-offset-2',
                '[&_strong]:text-foreground [&_strong]:font-bold',
                '[&_ol]:marker:text-muted-foreground [&_ol]:list-decimal [&_ol]:space-y-2 [&_ol]:pl-6 [&_ol]:marker:font-bold',
                '[&_ul]:marker:text-info-text [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-6',
            )}
        >
            {section.body}
        </div>
    </section>
);
