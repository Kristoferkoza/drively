import { FileQuestion } from 'lucide-react';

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
                        <h3 className="font-heading font-bold tracking-tight text-pretty">
                            {question}
                        </h3>
                        <p className="text-muted-foreground text-sm text-pretty">
                            {answer}
                        </p>
                    </CardContent>
                </Card>
            ))}
        </div>
    </SectionBand>
);
