import { Heading } from '@/components/Heading';

import { cn } from '@/lib/cn';

import type { LegalSectionData } from './legal-types';

/** Consistent prose treatment, so a content file only supplies semantic JSX. */
export const LegalSection = ({ section }: { section: LegalSectionData }) => (
    <section id={section.id} className="scroll-mt-8">
        <div className="flex items-baseline gap-3">
            <span className="font-heading text-info-text text-2xl font-bold tracking-tight tabular-nums">
                §{section.no}
            </span>
            <Heading level={2} className="sm:text-2xl">
                {section.title}
            </Heading>
        </div>

        <div
            className={cn(
                'text-foreground mt-4 space-y-4 text-[0.95rem] leading-[1.75]',
                '[&_a]:text-info-text [&_a]:font-bold [&_a]:underline [&_a]:underline-offset-2',
                // Links inside a sentence: padding would stretch the line they
                // sit in, so on a phone the reach grows around them instead.
                'max-sm:[&_a]:relative max-sm:[&_a]:after:absolute max-sm:[&_a]:after:-inset-x-2 max-sm:[&_a]:after:-inset-y-[12px] max-sm:[&_a]:after:content-[""]',
                '[&_strong]:text-foreground [&_strong]:font-bold',
                '[&_ol]:marker:text-muted-foreground [&_ol]:list-decimal [&_ol]:space-y-2 [&_ol]:pl-6 [&_ol]:marker:font-bold',
                '[&_ul]:marker:text-info-text [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-6',
            )}
        >
            {section.body}
        </div>
    </section>
);
