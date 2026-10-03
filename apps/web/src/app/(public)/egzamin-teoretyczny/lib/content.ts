import {
    ClipboardCheck,
    GraduationCap,
    LineChart,
    type LucideIcon,
} from 'lucide-react';

import { BRAND_NAME } from '@/lib/brand';
import { publicRoutes } from '@/lib/routes';
import { absoluteUrl } from '@/lib/site-origin';
import {
    theoryExamFacts,
    theoryExamPreviewFacts,
} from '@/lib/theory-exam-facts';

type LearningStep = {
    icon: LucideIcon;
    title: string;
    description: string;
};

type FaqItem = {
    question: string;
    answer: string;
};

export const examPreview = {
    meta: `Pytanie 7 z ${theoryExamFacts.totalQuestions} · część specjalistyczna`,
    progress: 7 / theoryExamFacts.totalQuestions,
    timer: '18:42',
    question:
        'Czy kierujący pojazdem powinien zachować szczególną ostrożność podczas zbliżania się do przejścia dla pieszych?',
    answers: [
        { text: 'Tak', correct: true },
        { text: 'Nie' },
        { text: 'Tylko poza obszarem zabudowanym' },
    ],
    facts: theoryExamPreviewFacts,
};

export const learningSteps: LearningStep[] = [
    {
        icon: ClipboardCheck,
        title: 'Rozwiąż próbny egzamin',
        description:
            'Przejdź przez pytania w formacie zbliżonym do egzaminu WORD. Bez logowania, bez opłat.',
    },
    {
        icon: LineChart,
        title: 'Poznaj wynik od razu',
        description:
            'Od razu widzisz, ile brakuje do zdania i które tematy warto powtórzyć.',
    },
    {
        icon: GraduationCap,
        title: 'Załóż konto i ucz się dalej',
        description:
            'Konto zapisuje Twoje wyniki, a pełną teorię, powtórki i historię błędów otwiera Ci szkoła jazdy, w której robisz kurs.',
    },
];

export const faqItems: FaqItem[] = [
    {
        question: 'Czy test próbny zastępuje oficjalny egzamin państwowy?',
        answer: 'Nie. Test próbny pomaga przygotować się do egzaminu teoretycznego, ale nie jest oficjalnym egzaminem państwowym.',
    },
    {
        question: 'Czy po jednym podejściu mogę kontynuować naukę?',
        answer: 'Tak. Po zakończeniu próbnego podejścia możesz założyć konto, a pełną naukę teorii otworzy Ci szkoła jazdy, w której robisz kurs.',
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
