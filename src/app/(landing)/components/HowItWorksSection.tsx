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
    <section
        id="jak-to-dziala"
        className="bg-background py-20 px-4 md:px-10 lg:px-16"
        aria-labelledby="how-it-works-title"
    >
        <SectionHeader
            title="Jak to działa?"
            description="Trzy proste kroki dzielą Cię od prawa jazdy"
        />

        <ol className="grid grid-cols-1 gap-8 md:grid-cols-3 max-w-5xl mx-auto">
            {steps.map(({ title, description, icon: Icon }, index) => (
                <li
                    key={title}
                    className="relative animate-fade-up"
                    style={{ animationDelay: `${index * 150}ms` }}
                    aria-label={`Krok ${index + 1}: ${title}`}
                >
                    {/* Connector line */}
                    {index < steps.length - 1 && (
                        <div
                            className="bg-gray-200 absolute top-12 left-1/2 w-full md:block"
                            style={{ height: '0.5px' }}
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
