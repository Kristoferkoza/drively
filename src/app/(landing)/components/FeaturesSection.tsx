import {
    BarChart3,
    Bell,
    BookOpen,
    Calendar,
    Shield,
    Smartphone,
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
        title: 'Pełna baza pytań',
        description:
            'Wszystkie oficjalne pytania egzaminacyjne z 2025 roku, regularnie aktualizowane.',
    },
    {
        icon: BarChart3,
        title: 'Śledzenie postępów',
        description:
            'Szczegółowe statystyki i wizualizacje Twojej nauki. Wiedz, nad czym musisz popracować.',
    },
    {
        icon: Calendar,
        title: 'Harmonogram jazd',
        description:
            'Planuj praktyczne lekcje jazdy i synchronizuj kalendarz z instruktorem.',
    },
    {
        icon: Bell,
        title: 'Inteligentne przypomnienia',
        description:
            'Powiadomienia o nauce, nadchodzących jazdach i ważnych terminach.',
    },
    {
        icon: Shield,
        title: 'Realistyczne egzaminy',
        description:
            'Symulacje identyczne z prawdziwym egzaminem - 32 pytania, limit czasu, oficjalna punktacja.',
    },
    {
        icon: Smartphone,
        title: 'Ucz się wszędzie',
        description:
            'Aplikacja działa na każdym urządzeniu. Ucz się w autobusie, na przerwie czy w domu.',
    },
];

export const FeaturesSection = () => {
    return (
        <section
            id="funkcje"
            className="bg-white space-y-16 px-4 py-20 md:px-10 lg:px-16"
            aria-labelledby="features-title"
        >
            <SectionHeader
                title="Wszystko, czego potrzebujesz"
                description="Drively to kompletne narzędzie do nauki - od pierwszego pytania po zdany egzamin"
            />

            <div className="mx-auto grid max-w-6xl gap-6 sm:grid-cols-2 lg:grid-cols-3">
                {features.map(({ title, icon, description }, index) => (
                    <FeatureCard
                        key={title}
                        index={index}
                        title={title}
                        icon={icon}
                        description={description}
                    />
                ))}
            </div>
        </section>
    );
};
