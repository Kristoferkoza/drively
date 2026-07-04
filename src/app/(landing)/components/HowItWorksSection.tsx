import { Award, BookOpen, UserPlus, type LucideIcon } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { SectionHeader } from './SectionHeader';
import { StepCard } from './StepCard';

interface Step {
    slug: string;
    icon: LucideIcon;
}

const steps: Step[] = [
    { slug: 'createAccount', icon: UserPlus },
    { slug: 'learnAndChoose', icon: BookOpen },
    { slug: 'driveAndPass', icon: Award },
];

export const HowItWorksSection = async () => {
    const t = await getTranslations('landing.howItWorks');

    return (
        <section
            id="jak-to-dziala"
            className="bg-surface px-10 py-24 lg:px-16"
            aria-labelledby="how-it-works-title"
        >
            <SectionHeader
                eyebrow={t('eyebrow')}
                title={t('title')}
                description={t('description')}
            />

            <ol className="divide-border mx-auto mt-14 grid max-w-5xl grid-cols-1 divide-y md:grid-cols-3 md:divide-x md:divide-y-0">
                {steps.map(({ slug, icon }, index) => {
                    const title = t(`steps.${slug}.title`);

                    return (
                        <li
                            key={slug}
                            aria-label={t('stepAriaLabel', {
                                number: index + 1,
                                title,
                            })}
                        >
                            <StepCard
                                stepNumber={String(index + 1).padStart(2, '0')}
                                title={title}
                                description={t(`steps.${slug}.description`)}
                                icon={icon}
                            />
                        </li>
                    );
                })}
            </ol>
        </section>
    );
};
