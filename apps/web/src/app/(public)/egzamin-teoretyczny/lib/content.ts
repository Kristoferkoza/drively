import { BRAND_NAME } from '@/lib/brand';
import { publicRoutes } from '@/lib/routes';
import { absoluteUrl } from '@/lib/site-origin';

type FaqItem = {
    question: string;
    answer: string;
};

/** The state exam's own split; mirrors EXAM_SESSION_BLUEPRINT and the timings in the backend. */
export const EXAM_PARTS = [
    {
        name: 'Część podstawowa',
        facts: [
            { label: 'Pytania', value: '20' },
            { label: 'Odpowiedzi', value: 'Tak albo Nie' },
            { label: 'Na przeczytanie', value: '20 sekund' },
            { label: 'Na odpowiedź', value: '15 sekund' },
        ],
    },
    {
        name: 'Część specjalistyczna',
        facts: [
            { label: 'Pytania', value: '12' },
            { label: 'Odpowiedzi', value: 'Jedna z trzech' },
            { label: 'Na całe pytanie', value: '50 sekund' },
        ],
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
        question: 'Co zrobić po niezaliczonym teście?',
        answer: 'Wróć do pytań, w których był błąd, i ćwicz je bez zegara.',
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
