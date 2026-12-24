import { Heading } from '@/components/Heading';
import { DetailItem, DetailList } from '@/components/detail-list';

import { faqItems } from '../lib/content';

export const ExamFaqSection = () => (
    <section
        aria-labelledby="faq-heading"
        className="grid gap-8 lg:grid-cols-[minmax(0,4fr)_minmax(0,7fr)] lg:gap-16"
    >
        <Heading level={2} size="lg" id="faq-heading">
            Zanim zaczniesz
        </Heading>
        <DetailList
            unstyled
            className="divide-border border-border divide-y border-y"
        >
            {faqItems.map(({ question, answer }) => (
                <DetailItem
                    key={question}
                    label={question}
                    unstyled
                    className="space-y-2 py-5"
                    labelClassName="font-bold"
                    valueClassName="text-muted-foreground max-w-2xl text-pretty"
                >
                    {answer}
                </DetailItem>
            ))}
        </DetailList>
    </section>
);
