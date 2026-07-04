import { Award, BookOpen, Building2, Car, type LucideIcon } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { SectionEyebrow, SignTile } from '@/components/brand';

interface Stage {
    slug: string;
    icon: LucideIcon;
}

const stages: Stage[] = [
    { slug: 'theory', icon: BookOpen },
    { slug: 'schoolAndCourse', icon: Building2 },
    { slug: 'lessons', icon: Car },
    { slug: 'exam', icon: Award },
];

export const JourneyStrip = async () => {
    const t = await getTranslations('landing.journey');

    return (
        <section className="bg-ink px-10 py-16 lg:px-16">
            <div className="mx-auto max-w-5xl">
                <div className="flex justify-center">
                    <SectionEyebrow onInk>{t('eyebrow')}</SectionEyebrow>
                </div>

                <div className="relative mt-12 grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4">
                    {/* Dashed road connecting the stages */}
                    <div
                        aria-hidden="true"
                        className="absolute top-6 right-[12.5%] left-[12.5%] hidden border-t-2 border-dashed border-white/15 md:block"
                    />

                    {stages.map(({ slug, icon }) => (
                        <div
                            key={slug}
                            className="relative flex flex-col items-center gap-3 text-center"
                        >
                            <SignTile icon={icon} variant="onInk" size="md" />
                            <div className="space-y-1">
                                <p className="font-archivo font-bold text-white">
                                    {t(`steps.${slug}.title`)}
                                </p>
                                <p className="mx-auto max-w-45 text-sm text-white/55">
                                    {t(`steps.${slug}.description`)}
                                </p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
};
