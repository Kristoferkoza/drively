import Link from 'next/link';

import { ArrowRight, Check } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { SectionEyebrow } from '@/components/brand';
import { Button } from '@/components/ui/button';

import { HeroExamCard } from './HeroExamCard';

export const HeroSection = async () => {
    const t = await getTranslations('landing.hero');
    const tCommon = await getTranslations('common');

    const trustPoints = [
        t('trustPoints.questionBank'),
        t('trustPoints.schoolAndCourse'),
        t('trustPoints.scheduleAndProgress'),
    ];

    return (
        <section className="bg-sky relative overflow-hidden pt-16">
            {/* Ambient road atmosphere */}
            <div
                className="pointer-events-none absolute inset-0"
                aria-hidden="true"
            >
                <div className="absolute top-[-15%] right-[-10%] size-130 rounded-full bg-blue-600/10 blur-3xl" />
                <div className="absolute bottom-10 left-1/2 h-px w-full max-w-5xl -translate-x-1/2 border-t-2 border-dashed border-blue-600/15" />
            </div>

            <div className="relative mx-auto grid max-w-7xl grid-cols-1 gap-12 px-6 py-20 lg:grid-cols-[1fr_400px] lg:items-center lg:gap-16 lg:px-16 lg:py-28">
                {/* Left: message */}
                <div className="max-w-xl">
                    <div className="animate-landing-in mb-6">
                        <SectionEyebrow>{t('eyebrow')}</SectionEyebrow>
                    </div>

                    <h1 className="font-archivo animate-landing-in-d1 text-foreground mb-6 text-4xl font-bold tracking-tight text-balance md:text-5xl">
                        {t('titleLead')}{' '}
                        <span className="text-info-text">
                            {t('titleHighlight')}
                        </span>
                    </h1>

                    <p className="animate-landing-in-d2 text-muted-foreground mb-8 max-w-lg text-lg text-pretty">
                        {t('subtitle')}
                    </p>

                    <div className="animate-landing-in-d2 flex flex-col gap-3 sm:flex-row">
                        <Button asChild>
                            <Link href="/rejestracja">
                                {tCommon('signUp')}
                                <ArrowRight
                                    className="size-4 shrink-0"
                                    aria-hidden="true"
                                />
                            </Link>
                        </Button>
                        <Button variant="outline" asChild>
                            <Link href="#jak-to-dziala">
                                {t('howItWorksCta')}
                            </Link>
                        </Button>
                    </div>

                    <ul className="animate-landing-in-d3 mt-10 flex flex-wrap gap-x-6 gap-y-3 border-t border-blue-600/10 pt-7">
                        {trustPoints.map((point) => (
                            <li
                                key={point}
                                className="text-muted-foreground flex items-center gap-2 text-sm"
                            >
                                <span
                                    className="flex size-5 shrink-0 items-center justify-center rounded-full bg-blue-600/10"
                                    aria-hidden="true"
                                >
                                    <Check
                                        className="text-info-text size-3"
                                        strokeWidth={3}
                                    />
                                </span>
                                {point}
                            </li>
                        ))}
                    </ul>
                </div>

                {/* Right: product preview */}
                <div className="flex justify-center lg:justify-end">
                    <HeroExamCard />
                </div>
            </div>
        </section>
    );
};
