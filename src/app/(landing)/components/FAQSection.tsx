import { getTranslations } from 'next-intl/server';

import { SectionEyebrow } from '@/components/brand';
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from '@/components/ui/accordion';

import { BRAND_EMAIL, BRAND_NAME } from '@/lib/brand';

const faqSlugs = [
    'isFree',
    'questionsUpToDate',
    'examSimulations',
    'mobile',
    'prepTime',
    'forSchools',
] as const;

export const FAQSection = async () => {
    const t = await getTranslations('landing.faq');

    return (
        <section id="faq" className="bg-surface px-10 py-24 lg:px-16">
            <div className="mx-auto max-w-6xl">
                <div className="grid gap-12 lg:grid-cols-[280px_1fr] lg:gap-20">
                    {/* Left: header stays at the top of its column */}
                    <div className="lg:self-start">
                        <div className="mb-5">
                            <SectionEyebrow>{t('eyebrow')}</SectionEyebrow>
                        </div>
                        <h2 className="font-archivo text-foreground mb-4 text-3xl font-bold tracking-tight md:text-4xl">
                            {t('title')}
                        </h2>
                        <p className="text-muted-foreground text-sm">
                            {t('moreQuestions')}{' '}
                            <a
                                href={`mailto:${BRAND_EMAIL}`}
                                className="text-info-text underline-offset-4 hover:underline"
                            >
                                {t('contactCta')}
                            </a>
                        </p>
                    </div>

                    {/* Right: accordion */}
                    <Accordion type="single" collapsible className="space-y-3">
                        {faqSlugs.map((slug, index) => (
                            <AccordionItem key={slug} value={`item-${index}`}>
                                <AccordionTrigger>
                                    {t(`items.${slug}.question`, {
                                        brand: BRAND_NAME,
                                    })}
                                </AccordionTrigger>
                                <AccordionContent className="text-muted-foreground">
                                    {t(`items.${slug}.answer`, {
                                        brand: BRAND_NAME,
                                        email: BRAND_EMAIL,
                                    })}
                                </AccordionContent>
                            </AccordionItem>
                        ))}
                    </Accordion>
                </div>
            </div>
        </section>
    );
};
