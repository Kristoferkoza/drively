import { Award, BookOpen, UserPlus, type LucideIcon } from 'lucide-react';

import { SectionIntro, StepSequence } from '@/components/marketing';

import { isModuleEnabled } from '@/lib/feature-flags';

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
        ...(isModuleEnabled('marketplace')
            ? {
                  title: 'Ucz się i wybierz szkołę',
                  description:
                      'Przerabiaj teorię i symulacje WORD, śledź postęp i znajdź szkołę oraz kurs dla siebie.',
              }
            : {
                  title: 'Ucz się teorii',
                  description:
                      'Przerabiaj teorię i symulacje WORD i śledź postęp. Kurs w swojej szkole jazdy widzisz w tym samym miejscu.',
              }),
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
        <SectionIntro
            titleId="how-it-works-title"
            eyebrow="Jak to działa?"
            title="Trzy kroki do prawa jazdy"
            description="Zacznij w kilka sekund - bez karty kredytowej, bez zobowiązań."
        />

        <StepSequence steps={steps} className="mx-auto mt-14 max-w-5xl" />
    </section>
);
