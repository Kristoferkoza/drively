import { Heading } from '@/components/Heading';
import { DetailItem, DetailList } from '@/components/detail-list';

import { theoryExamFacts } from '@/lib/theory-exam-facts';

import { EXAM_PARTS } from '../lib/content';

export const ExamFormatSection = () => (
    <section
        aria-labelledby="format-heading"
        className="grid gap-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-16"
    >
        <div className="space-y-4">
            <Heading level={2} size="lg" id="format-heading">
                {theoryExamFacts.totalQuestions} pytania,{' '}
                {theoryExamFacts.timeLimitMinutes} minut
            </Heading>
            <p className="text-muted-foreground max-w-md text-pretty">
                Do zdobycia są {theoryExamFacts.maxScore} punkty, a zdajesz od{' '}
                {theoryExamFacts.passScore}. Dwie pomyłki w pytaniach za 3
                punkty jeszcze się mieszczą, trzecia już nie.
            </p>
        </div>

        <div className="divide-border border-border divide-y border-y">
            {EXAM_PARTS.map(({ name, facts }) => (
                <div
                    key={name}
                    className="grid gap-4 py-6 sm:grid-cols-[minmax(0,2fr)_minmax(0,5fr)]"
                >
                    <Heading level={3} size="md">
                        {name}
                    </Heading>
                    <DetailList unstyled className="space-y-2">
                        {facts.map(({ label, value }) => (
                            <DetailItem
                                key={label}
                                label={label}
                                className="flex justify-between gap-6"
                                labelClassName="text-base"
                                valueClassName="text-right font-bold"
                            >
                                {value}
                            </DetailItem>
                        ))}
                    </DetailList>
                </div>
            ))}
        </div>
    </section>
);
