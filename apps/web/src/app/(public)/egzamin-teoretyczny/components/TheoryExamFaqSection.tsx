import { FileQuestion } from 'lucide-react';

import { SectionEyebrow } from '@/components/brand';
import { Card, CardContent } from '@/components/ui/card';

import { faqItems } from '../lib/content';

export const TheoryExamFaqSection = () => (
    <section aria-labelledby="faq-heading" className="space-y-8">
        <div className="max-w-2xl space-y-4">
            <SectionEyebrow>Najczęstsze pytania</SectionEyebrow>
            <h2
                id="faq-heading"
                className="font-heading text-3xl font-bold tracking-tight text-balance"
            >
                Krótko o egzaminie teoretycznym
            </h2>
        </div>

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
    </section>
);
