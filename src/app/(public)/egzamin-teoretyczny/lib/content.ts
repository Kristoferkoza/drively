import { Clock3, ShieldCheck, Target, type LucideIcon } from 'lucide-react';

import { BRAND_NAME } from '@/lib/brand';
import { publicRoutes } from '@/lib/routes';
import { absoluteUrl } from '@/lib/site-origin';

export type ExamFact = {
    label: string;
    value: string;
};

export type LearningStep = {
    title: string;
    description: string;
};

export type FeatureCard = {
    icon: LucideIcon;
    title: string;
    description: string;
};

export type FaqItem = {
    question: string;
    answer: string;
};

export const examFacts: ExamFact[] = [
    { label: 'Czas na egzamin', value: '25 min' },
    { label: 'Liczba pytań', value: '32' },
    { label: 'Próg zaliczenia', value: '68 / 74 pkt' },
];

export const benefits = [
    'Zobaczysz format podobny do prawdziwego egzaminu teoretycznego.',
    'Sprawdzisz, które obszary wymagają powtórki przed dalszą nauką.',
    'Po zakończeniu łatwo przejdziesz do konta i pełnego planu nauki.',
];

export const learningSteps: LearningStep[] = [
    {
        title: 'Rozwiąż próbny egzamin',
        description:
            'Przejdź przez pytania w trybie zbliżonym do egzaminu państwowego i sprawdź swój aktualny poziom.',
    },
    {
        title: 'Zobacz wynik i kolejne kroki',
        description:
            'Po teście dostaniesz jasny sygnał, czy jesteś blisko zdania, czy warto wrócić do konkretnych tematów.',
    },
    {
        title: 'Kontynuuj naukę z planem',
        description:
            'Po utworzeniu konta możesz przejść do pełnej teorii, historii podejść i materiałów dostępnych w subskrypcji.',
    },
];

export const featureCards: FeatureCard[] = [
    {
        icon: Clock3,
        title: 'Realistyczny rytm pracy',
        description:
            'Poznasz limit czasu, punktację i strukturę pytań, zanim rozpoczniesz właściwy test.',
    },
    {
        icon: Target,
        title: 'Jasny cel po teście',
        description:
            'Po wyniku łatwiej zdecydować, czy powtórzyć teorię, założyć konto albo odblokować pełny dostęp.',
    },
    {
        icon: ShieldCheck,
        title: 'Bez presji i bez zobowiązań',
        description:
            'Możesz sprawdzić formę egzaminu zanim zdecydujesz, czy chcesz kontynuować naukę w aplikacji.',
    },
];

export const faqItems: FaqItem[] = [
    {
        question: 'Czy test próbny zastępuje oficjalny egzamin państwowy?',
        answer: 'Nie. Test próbny pomaga przygotować się do egzaminu teoretycznego, ale nie jest oficjalnym egzaminem państwowym.',
    },
    {
        question: 'Czy po jednym podejściu mogę kontynuować naukę?',
        answer: 'Tak. Po zakończeniu próbnego podejścia możesz przejść do rejestracji i odblokować pełną naukę teorii w subskrypcji.',
    },
    {
        question: 'Co warto zrobić po niezaliczonym teście?',
        answer: 'Najlepiej wrócić do tematów, w których pojawiły się błędy, a następnie ćwiczyć pytania w spokojnym trybie nauki.',
    },
];

export const faqJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqItems.map(({ question, answer }) => ({
        '@type': 'Question',
        name: question,
        acceptedAnswer: {
            '@type': 'Answer',
            text: answer,
        },
    })),
};

export const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
        {
            '@type': 'ListItem',
            position: 1,
            name: BRAND_NAME,
            item: absoluteUrl('/'),
        },
        {
            '@type': 'ListItem',
            position: 2,
            name: 'Egzamin teoretyczny',
            item: absoluteUrl(publicRoutes.theoryExam.format()),
        },
    ],
};
