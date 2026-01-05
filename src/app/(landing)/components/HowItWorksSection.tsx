import { Award, BookOpen, UserPlus } from 'lucide-react';
import { StepCard } from './StepCard';
import { SectionHeader } from './SectionHeader';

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
            'Przerabiaj moduły teoretyczne, rozwiązuj testy i śledź swój postęp na bieżąco.',
    },
    {
        icon: Award,
        title: 'Zdaj egzamin!',
        description:
            'Ćwicz na realistycznych symulacjach egzaminu i poczuj się pewnie w dniu testu.',
    },
];

export const HowItWorksSection = () => (
    <section id="jak-to-dziala" className="bg-background space-y-16 py-20 px-4 md:px-10 lg:px-16">
        <SectionHeader title='Jak to działa?' description='Trzy proste kroki dzielą Cię od prawa jazdy' />

        <div className="mx-auto grid max-w-5xl gap-8 md:grid-cols-3">
            {steps.map(({ title, description, icon: Icon }, index) => (
                <div
                    key={title}
                    className="animate-fade-up relative"
                    style={{ animationDelay: `${index * 150}ms` }}
                >
                    {/* Connector line */}
                    {index < steps.length - 1 && (
                        <div className="bg-border absolute top-12 left-1/2 hidden h-0.5 w-full md:block" />
                    )}

                    <StepCard
                        step={index < 9 ? `0${index + 1}` : `${index + 1}`}
                        title={title}
                        description={description}
                        icon={Icon}
                    />
                </div>
            ))}
        </div>
    </section>
);
