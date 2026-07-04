import { BarChart3, Calendar, Users, type LucideIcon } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { SignTile } from '@/components/brand';
import { Button } from '@/components/ui/button';

import { BRAND_EMAIL } from '@/lib/brand';

import { SectionHeader } from './SectionHeader';

interface Benefit {
    slug: string;
    icon: LucideIcon;
}

const benefits: Benefit[] = [
    { slug: 'students', icon: Users },
    { slug: 'schedule', icon: Calendar },
    { slug: 'reports', icon: BarChart3 },
];

export const SchoolSection = async () => {
    const t = await getTranslations('landing.school');

    return (
        <section id="dla-szkol" className="bg-ink px-10 py-24 lg:px-16">
            <div className="mx-auto max-w-6xl">
                <SectionHeader
                    onInk
                    eyebrow={t('eyebrow')}
                    title={t('title')}
                    description={t('description')}
                />

                <div className="mt-14 grid gap-4 md:grid-cols-3">
                    {benefits.map(({ slug, icon }) => (
                        <div
                            key={slug}
                            className="rounded-2xl border border-white/10 bg-white/5 p-6 transition-colors hover:border-white/20 hover:bg-white/[0.07]"
                        >
                            <SignTile
                                icon={icon}
                                variant="onInk"
                                size="md"
                                className="mb-4"
                            />
                            <h3 className="font-archivo mb-2 font-bold text-white">
                                {t(`benefits.${slug}.title`)}
                            </h3>
                            <p className="text-sm text-white/60">
                                {t(`benefits.${slug}.description`)}
                            </p>
                        </div>
                    ))}
                </div>

                <div className="mt-12 text-center">
                    <Button
                        asChild
                        variant="outline"
                        className="border-white/20 bg-white/5 text-white hover:border-white/30 hover:bg-white/10"
                    >
                        <a href={`mailto:${BRAND_EMAIL}`}>{t('contactCta')}</a>
                    </Button>
                    <p className="mt-3 text-sm text-white/40">
                        {t('contactNote')}
                    </p>
                </div>
            </div>
        </section>
    );
};
