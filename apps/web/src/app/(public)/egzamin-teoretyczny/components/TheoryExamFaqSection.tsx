import { FileQuestion } from 'lucide-react';

import { Heading } from '@/components/Heading';
import { SectionBand, SectionIntro } from '@/components/marketing';
import { Card, CardContent } from '@/components/ui/card';

import { faqItems } from '../lib/content';

export const TheoryExamFaqSection = () => (
    <SectionBand
        background="surface"
        labelledBy="faq-heading"
        className="space-y-8"
    >
        <SectionIntro
            align="left"
            className="max-w-2xl"
            eyebrow="Najczęstsze pytania"
            titleId="faq-heading"
            title="Krótko o egzaminie teoretycznym"
        />

        <div className="grid gap-4 md:grid-cols-3">
            {faqItems.map(({ question, answer }) => (
                <Card key={question} className="h-full">
                    <CardContent className="space-y-3 p-5">
                        <FileQuestion
                            className="text-info-text size-6"
                            aria-hidden="true"
                        />
                        <Heading level={3} className="text-pretty">
                            {question}
                        </Heading>
                        <p className="text-muted-foreground text-sm text-pretty">
                            {answer}
                        </p>
                    </CardContent>
                </Card>
            ))}
        </div>
    </SectionBand>
);
