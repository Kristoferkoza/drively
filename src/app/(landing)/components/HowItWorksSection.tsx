import { Award, BookOpen, UserPlus } from 'lucide-react';

import { SectionHeader } from './SectionHeader';
import { StepCard } from './StepCard';

interface Step {
    title: string;
    description: string;
    icon: React.ComponentType<React.SVGProps<SVGSVGElement>>;
}

const steps: Step[] = [
    {
        icon: UserPlus,
        title: 'Załóż darmowe konto',
        description:
            'Rejestracja zajmuje mniej niż minutę. Bez karty kredytowej, bez zobowiązań.',
    },
    {
        icon: BookOpen,
        title: 'Ucz się w swoim tempie',
        description:
            'Przerabiaj moduły teorii, rozwiązuj testy i śledź postęp. Synchronizacja między urządzeniami.',
    },
    {
        icon: Award,
        title: 'Zdaj egzamin teorii',
        description:
            'Ćwicz na realistycznych symulacjach — 32 pytania, 25 minut, oficjalna punktacja WORD.',
    },
];

export const HowItWorksSection = () => (
    <section
        id="jak-to-dziala"
        className="bg-surface px-10 py-20 lg:px-16"
        aria-labelledby="how-it-works-title"
    >
        <SectionHeader
            eyebrow="Jak to działa?"
            title="Trzy kroki do zdanego egzaminu"
            description="Zacznij naukę w kilka sekund — bez karty kredytowej, bez zobowiązań."
        />

        <ol className="divide-border mx-auto mt-14 grid max-w-5xl grid-cols-1 divide-y md:grid-cols-3 md:divide-x md:divide-y-0">
            {steps.map(({ title, description, icon }, index) => (
                <li key={title} aria-label={`Krok ${index + 1}: ${title}`}>
                    <StepCard
                        stepNumber={String(index + 1).padStart(2, '0')}
                        title={title}
                        description={description}
                        icon={icon}
                    />
                </li>
            ))}
        </ol>
    </section>
);
