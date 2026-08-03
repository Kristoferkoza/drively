import { Award, BookOpen, UserPlus, type LucideIcon } from 'lucide-react';

import { SectionHeader } from './SectionHeader';
import { StepCard } from './StepCard';

interface Step {
    title: string;
    description: string;
    icon: LucideIcon;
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
        title: 'Ucz się i wybierz szkołę',
        description:
            'Przerabiaj teorię i symulacje WORD, śledź postęp i znajdź szkołę oraz kurs dla siebie.',
    },
    {
        icon: Award,
        title: 'Jeźdź i zdaj egzamin',
        description:
            'Planuj jazdy, monitoruj postęp kursu i przygotuj się na egzamin - teorię i praktykę.',
    },
];

export const HowItWorksSection = () => (
    <section
        id="jak-to-dziala"
        className="bg-surface px-10 py-24 lg:px-16"
        aria-labelledby="how-it-works-title"
    >
        <SectionHeader
            titleId="how-it-works-title"
            eyebrow="Jak to działa?"
            title="Trzy kroki do prawa jazdy"
            description="Zacznij w kilka sekund - bez karty kredytowej, bez zobowiązań."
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
