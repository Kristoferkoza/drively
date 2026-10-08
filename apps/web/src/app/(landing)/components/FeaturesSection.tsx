import {
    BarChart3,
    Bell,
    BookOpen,
    Building2,
    Calendar,
    Shield,
    type LucideIcon,
} from 'lucide-react';

import { FeatureCard, SectionIntro } from '@/components/marketing';

import { isModuleEnabled } from '@/lib/feature-flags';
import {
    ACCOUNT_PROMISE,
    FULL_MOCK_EXAM_FORMS,
    formatFreeExamAttempts,
} from '@/lib/theory-exam-facts';

interface Feature {
    icon: LucideIcon;
    title: string;
    description: string;
}

const features: Feature[] = [
    {
        icon: BookOpen,
        title: 'Oficjalna baza pytań WORD',
        description: `Oficjalna baza pytań egzaminacyjnych dla kategorii B, regularnie aktualizowana zgodnie z materiałami WORD. Z filmami i zdjęciami - identycznie jak na prawdziwym egzaminie. ${ACCOUNT_PROMISE}`,
    },
    {
        icon: Shield,
        title: 'Symulacje egzaminu',
        description:
            // A sentence about price has to be true for the person reading it,
            // who does not have an account yet.
            `Testy identyczne z prawdziwym egzaminem: 32 pytania, 25 minut, oficjalna punktacja WORD. Bez opłat masz ${formatFreeExamAttempts(FULL_MOCK_EXAM_FORMS)} dziennie.`,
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
        <SectionIntro
            titleId="features-title"
            eyebrow="Funkcje"
            title="Wszystko, czego potrzebujesz"
            description={`Od teorii, przez ${isModuleEnabled('marketplace') ? 'wybór szkoły i kursu' : 'kurs w szkole jazdy'}, po jazdy i postęp - w jednej aplikacji.`}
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
