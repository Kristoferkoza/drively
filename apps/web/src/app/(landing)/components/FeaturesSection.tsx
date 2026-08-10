import {
    BarChart3,
    Bell,
    BookOpen,
    Building2,
    Calendar,
    Shield,
    type LucideIcon,
} from 'lucide-react';

import { FeatureCard } from './FeatureCard';
import { SectionHeader } from './SectionHeader';

interface Feature {
    icon: LucideIcon;
    title: string;
    description: string;
}

const features: Feature[] = [
    {
        icon: BookOpen,
        title: 'Pełna baza pytań WORD',
        description:
            'Wszystkie oficjalne pytania egzaminacyjne kat. B z 2025 roku, regularnie aktualizowane zgodnie z bazą WORD. Z filmami i zdjęciami - identycznie jak na prawdziwym egzaminie.',
    },
    {
        icon: Shield,
        title: 'Symulacje egzaminu',
        description:
            // Until 2026-08-08 this promised "Ćwicz tyle razy, ile potrzebujesz
            // - bez żadnych limitów", while an account without theory access
            // gets one exam a day (payments/entitlements/theory.py). A sentence
            // about price has to be true for the person reading it, and the
            // person reading the landing page does not have an account yet.
            'Testy identyczne z prawdziwym egzaminem: 32 pytania, 25 minut, oficjalna punktacja WORD. Jeden pełny egzamin próbny dziennie masz bez opłat.',
    },
    {
        icon: BarChart3,
        title: 'Śledzenie postępów',
        description: 'Szczegółowe statystyki nauki - wiedz, co powtórzyć.',
    },
    {
        icon: Calendar,
        title: 'Harmonogram jazd',
        description: 'Planuj lekcje i śledź godziny w kalendarzu.',
    },
    {
        icon: Bell,
        title: 'Powiadomienia',
        description: 'Przypomnienia o jazdach i ważnych terminach.',
    },
    {
        icon: Building2,
        title: 'Panel szkoły jazdy',
        description: 'Kursanci, grafik i finanse w jednym miejscu.',
    },
];

export const FeaturesSection = () => (
    <section
        id="funkcje"
        className="bg-muted px-10 py-24 lg:px-16"
        aria-labelledby="features-title"
    >
        <SectionHeader
            titleId="features-title"
            eyebrow="Funkcje"
            title="Wszystko, czego potrzebujesz"
            description="Od teorii, przez wybór szkoły i kursu, po jazdy i postęp - w jednej aplikacji."
        />

        <div className="mx-auto mt-14 max-w-6xl space-y-4">
            {/* Two large hero feature cards */}
            <div className="grid gap-4 md:grid-cols-2">
                {features.slice(0, 2).map(({ title, icon, description }) => (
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
