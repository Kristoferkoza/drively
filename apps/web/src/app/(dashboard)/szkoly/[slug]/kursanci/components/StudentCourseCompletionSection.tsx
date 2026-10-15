import type { ReactNode } from 'react';

import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from '@/components/ui/accordion';

import {
    isCourseCompletionInView,
    type CompletionCertificateState,
} from '../lib/schemas/completion-certificate';

const SECTION = 'course-completion';

// Far from its end a course has nothing to close yet, so the certificate, the
// package and the closure wait behind one click instead of filling the tab.
export const StudentCourseCompletionSection = ({
    certificateState,
    closedAt,
    children,
}: {
    certificateState: CompletionCertificateState | null;
    closedAt: Date | null;
    children: ReactNode;
}) => {
    const requirements = certificateState?.requirements ?? [];
    const metCount = requirements.filter(
        (requirement) => requirement.met,
    ).length;

    return (
        <Accordion
            type="single"
            collapsible
            defaultValue={
                isCourseCompletionInView(certificateState, closedAt)
                    ? SECTION
                    : undefined
            }
        >
            <AccordionItem
                value={SECTION}
                className="overflow-visible border-0 bg-transparent"
            >
                <AccordionTrigger className="bg-card rounded-lg border p-4">
                    <span className="space-y-1">
                        <span className="block">
                            Zaświadczenie i zamknięcie kursu
                        </span>
                        <span className="text-muted-foreground block text-xs font-normal">
                            Pakiet dokumentów i zakończenie szkolenia.
                            {requirements.length > 0 &&
                                ` Przesłanki zaświadczenia: spełnione ${metCount} z ${requirements.length}.`}
                        </span>
                    </span>
                </AccordionTrigger>
                <AccordionContent className="space-y-4 px-0 pt-4 pb-0">
                    {children}
                </AccordionContent>
            </AccordionItem>
        </Accordion>
    );
};
