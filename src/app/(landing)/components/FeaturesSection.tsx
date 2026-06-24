import {
    BarChart3,
    Bell,
    BookOpen,
    Building2,
    Calendar,
    Shield,
} from 'lucide-react';

import { FeatureCard } from './FeatureCard';
import { SectionHeader } from './SectionHeader';

interface Feature {
    icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
    title: string;
    description: string;
}

const features: Feature[] = [
    {
        icon: BookOpen,
        title: 'Pełna baza pytań WORD',
        description:
            'Wszystkie oficjalne pytania egzaminacyjne kat. B z 2025 roku, regularnie aktualizowane zgodnie z bazą WORD.',
    },
    {
        icon: Shield,
        title: 'Symulacje egzaminu',
        description:
            'Testy identyczne z prawdziwym egzaminem: 32 pytania, 25 minut, oficjalna punktacja WORD.',
    },
    {
        icon: BarChart3,
        title: 'Śledzenie postępów',
        description:
            'Szczegółowe statystyki nauki. Wiedz, które pytania sprawiają Ci trudność i co warto powtórzyć.',
    },
    {
        icon: Calendar,
        title: 'Harmonogram jazd',
        description:
            'Planuj praktyczne lekcje jazdy i śledź godziny w kalendarzu. Synchronizacja z instruktorem.',
    },
    {
        icon: Bell,
        title: 'Powiadomienia',
        description:
            'Przypomnienia o zaplanowanych jazdach, ważnych terminach i aktualnościach ze szkoły.',
    },
    {
        icon: Building2,
        title: 'Panel szkoły jazdy',
        description:
            'Kompletne narzędzie dla szkół: zarządzanie kursantami, grafikiem instruktorów i finansami.',
    },
];

export const FeaturesSection = () => (
    <section
        id="funkcje"
        className="bg-surface space-y-16 px-10 py-20 lg:px-16"
        aria-labelledby="features-title"
    >
        <SectionHeader
            title="Wszystko, czego potrzebujesz"
            description="Od pierwszego pytania po zdany egzamin — i nie tylko"
        />

        <div className="mx-auto grid max-w-6xl gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map(({ title, icon, description }) => (
                <FeatureCard
                    key={title}
                    title={title}
                    icon={icon}
                    description={description}
                />
            ))}
        </div>
    </section>
);
