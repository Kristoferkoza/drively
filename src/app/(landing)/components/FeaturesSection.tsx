import {
    BarChart3,
    Bell,
    BookOpen,
    Building2,
    Calendar,
    Shield,
    type LucideIcon,
} from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { FeatureCard } from './FeatureCard';
import { SectionHeader } from './SectionHeader';

interface Feature {
    slug: string;
    icon: LucideIcon;
}

const featureIcons: Feature[] = [
    { slug: 'questionBank', icon: BookOpen },
    { slug: 'examSimulations', icon: Shield },
    { slug: 'progressTracking', icon: BarChart3 },
    { slug: 'drivingSchedule', icon: Calendar },
    { slug: 'notifications', icon: Bell },
    { slug: 'schoolPanel', icon: Building2 },
];

export const FeaturesSection = async () => {
    const t = await getTranslations('landing.features');

    const features = featureIcons.map(({ slug, icon }) => ({
        icon,
        title: t(`items.${slug}.title`),
        description: t(`items.${slug}.description`),
    }));

    return (
        <section
            id="funkcje"
            className="bg-muted px-10 py-24 lg:px-16"
            aria-labelledby="features-title"
        >
            <SectionHeader
                eyebrow={t('eyebrow')}
                title={t('title')}
                description={t('description')}
            />

            <div className="mx-auto mt-14 max-w-6xl space-y-4">
                {/* Two large hero feature cards */}
                <div className="grid gap-4 md:grid-cols-2">
                    {features
                        .slice(0, 2)
                        .map(({ title, icon, description }) => (
                            <FeatureCard
                                key={title}
                                title={title}
                                icon={icon}
                                description={description}
                                large
                            />
                        ))}
                </div>

                {/* Four smaller cards */}
                <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                    {features.slice(2).map(({ title, icon, description }) => (
                        <FeatureCard
                            key={title}
                            title={title}
                            icon={icon}
                            description={description}
                        />
                    ))}
                </div>
            </div>
        </section>
    );
};
