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
        className="bg-background space-y-16 px-10 py-20 lg:px-16"
        aria-labelledby="how-it-works-title"
    >
        <SectionHeader
            title="Jak to działa?"
            description="Trzy kroki do zdanego egzaminu teorii"
        />

        <ol className="mx-auto grid max-w-5xl grid-cols-1 gap-8 md:grid-cols-3">
            {steps.map(({ title, description, icon: Icon }, index) => (
                <li
                    key={title}
                    className="relative"
                    aria-label={`Krok ${index + 1}: ${title}`}
                >
                    {index < steps.length - 1 && (
                        <div
                            className="bg-border absolute top-12 left-1/2 hidden h-px w-full md:block"
                            aria-hidden="true"
                        />
                    )}

                    <StepCard
                        step={index < 9 ? `0${index + 1}` : `${index + 1}`}
                        title={title}
                        description={description}
                        icon={Icon}
                    />
                </li>
            ))}
        </ol>
    </section>
);
