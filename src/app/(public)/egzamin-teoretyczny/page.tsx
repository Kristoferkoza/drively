import type { ReactNode } from 'react';

import Link from 'next/link';

import {
    ArrowRight,
    BookOpenCheck,
    Check,
    Clock3,
    FileQuestion,
    GraduationCap,
    LockKeyhole,
    ShieldCheck,
    Sparkles,
    Target,
} from 'lucide-react';

import { JsonLd } from '@/components/JsonLd';
import { SectionEyebrow } from '@/components/brand';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

import { BRAND_NAME } from '@/lib/brand';
import { publicRoutes } from '@/lib/routes';
import { publicPageMetadata } from '@/lib/seo/metadata';
import { absoluteUrl } from '@/lib/site-origin';

export const metadata = publicPageMetadata({
    title: 'Egzamin teoretyczny na prawo jazdy - test próbny online',
    description:
        'Sprawdź, jak wygląda egzamin teoretyczny na prawo jazdy. Poznaj zasady testu, typy pytań i przygotuj się do nauki teorii w Drivingo.',
    canonical: publicRoutes.theoryExam.format(),
});

const examFacts = [
    { label: 'Czas na egzamin', value: '25 min' },
    { label: 'Liczba pytań', value: '32' },
    { label: 'Próg zaliczenia', value: '68 / 74 pkt' },
];

const benefits = [
    'Zobaczysz format podobny do prawdziwego egzaminu teoretycznego.',
    'Sprawdzisz, które obszary wymagają powtórki przed dalszą nauką.',
    'Po zakończeniu łatwo przejdziesz do konta i pełnego planu nauki.',
];

const learningSteps = [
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

const featureCards = [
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

const faqItems = [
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

const faqJsonLd = {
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

const breadcrumbJsonLd = {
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

const CheckItem = ({ children }: { children: ReactNode }) => (
    <li className="flex gap-3">
        <span
            className="bg-blue-600/10 text-info-text mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full"
            aria-hidden="true"
        >
            <Check className="size-4" strokeWidth={3} />
        </span>
        <span>{children}</span>
    </li>
);

const ExamPreviewCard = () => (
    <Card className="relative overflow-hidden border-blue-600/15 bg-white/90 shadow-card dark:bg-card/95">
        <div
            className="absolute inset-x-0 top-0 h-1 bg-blue-600"
            aria-hidden="true"
        />
        <CardContent className="space-y-6 p-5 sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                    <Badge variant="pending" showIcon={false}>
                        Przykładowy ekran egzaminu
                    </Badge>
                    <h2 className="font-archivo text-xl font-bold tracking-tight">
                        Egzamin teoretyczny kat. B
                    </h2>
                    <p className="text-muted-foreground text-sm">
                        Pytanie 7 z 32 · część specjalistyczna
                    </p>
                </div>
                <div className="bg-muted text-foreground w-fit rounded-lg px-3 py-2 text-sm font-bold">
                    18:42
                </div>
            </div>

            <div className="bg-sky rounded-xl border p-4">
                <p className="text-sm font-bold">Pytanie przykładowe</p>
                <p className="mt-2 text-pretty">
                    Czy kierujący pojazdem powinien zachować szczególną ostrożność
                    podczas zbliżania się do przejścia dla pieszych?
                </p>
            </div>

            <div
                className="grid gap-3"
                role="list"
                aria-label="Przykładowe odpowiedzi"
            >
                {['Tak', 'Nie', 'Tylko poza obszarem zabudowanym'].map(
                    (answer, index) => (
                        <div
                            key={answer}
                            className="border-border bg-background flex items-center gap-3 rounded-lg border px-4 py-3"
                            role="listitem"
                        >
                            <span
                                className="border-border bg-surface flex size-7 shrink-0 items-center justify-center rounded-full border text-sm font-bold"
                                aria-hidden="true"
                            >
                                {String.fromCharCode(65 + index)}
                            </span>
                            <span className="text-sm">{answer}</span>
                        </div>
                    ),
                )}
            </div>

            <div className="grid grid-cols-3 gap-3 border-t pt-5">
                {examFacts.map(({ label, value }) => (
                    <div key={label} className="min-w-0">
                        <p className="font-archivo text-lg font-bold">
                            {value}
                        </p>
                        <p className="text-muted-foreground text-xs text-pretty">
                            {label}
                        </p>
                    </div>
                ))}
            </div>
        </CardContent>
    </Card>
);

export default function PublicTheoryExamPage() {
    return (
        <>
            <JsonLd data={breadcrumbJsonLd} />
            <JsonLd data={faqJsonLd} />

            <div className="space-y-16 pb-10 sm:space-y-20">
                <section className="bg-sky -mx-4 -mt-8 px-4 py-12 sm:-mx-10 sm:px-10 sm:py-16 lg:-mx-16 lg:px-16">
                    <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-[minmax(0,1fr)_420px] lg:items-center lg:gap-16">
                        <div className="max-w-3xl space-y-7">
                            <SectionEyebrow>
                                Egzamin teoretyczny online
                            </SectionEyebrow>

                            <div className="space-y-5">
                                <h1 className="font-archivo text-foreground text-4xl font-bold tracking-tight text-balance md:text-5xl">
                                    Sprawdź, jak wygląda egzamin teoretyczny na
                                    prawo jazdy
                                </h1>
                                <p className="text-muted-foreground max-w-2xl text-lg text-pretty">
                                    Zobacz format pytań, punktację i przebieg
                                    testu zanim przejdziesz do pełnej nauki.
                                    Jedno próbne podejście pomaga szybko ocenić,
                                    czy jesteś gotowy na egzamin, czy warto
                                    jeszcze poćwiczyć teorię.
                                </p>
                            </div>

                            <div className="flex flex-col gap-3 sm:flex-row">
                                <Button asChild>
                                    <Link href="/rejestracja?next=%2Fteoria%2Fegzamin-probny">
                                        Chcę kontynuować naukę
                                        <ArrowRight
                                            className="size-4 shrink-0"
                                            aria-hidden="true"
                                        />
                                    </Link>
                                </Button>
                                <Button variant="outline" asChild>
                                    <a href="#jak-dziala-egzamin">
                                        Zobacz zasady egzaminu
                                    </a>
                                </Button>
                            </div>

                            <ul className="grid gap-3 text-sm sm:grid-cols-3">
                                {examFacts.map(({ label, value }) => (
                                    <li
                                        key={label}
                                        className="bg-background/80 rounded-xl border p-4"
                                    >
                                        <p className="font-archivo text-2xl font-bold">
                                            {value}
                                        </p>
                                        <p className="text-muted-foreground mt-1">
                                            {label}
                                        </p>
                                    </li>
                                ))}
                            </ul>
                        </div>

                        <ExamPreviewCard />
                    </div>
                </section>

                <section
                    id="jak-dziala-egzamin"
                    aria-labelledby="how-exam-works-heading"
                    className="grid gap-8 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1fr)] lg:items-start"
                >
                    <div className="space-y-4">
                        <SectionEyebrow>Jak działa próbny test</SectionEyebrow>
                        <h2
                            id="how-exam-works-heading"
                            className="font-archivo text-3xl font-bold tracking-tight text-balance"
                        >
                            Najpierw szybkie sprawdzenie, potem świadoma decyzja
                        </h2>
                        <p className="text-muted-foreground text-pretty">
                            Najpierw poznajesz rytm testu i sprawdzasz swój poziom.
                            Po wyniku możesz zdecydować, czy chcesz przejść do
                            pełnej nauki teorii, historii podejść i dodatkowych
                            trybów ćwiczeń.
                        </p>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-1">
                        {learningSteps.map(({ title, description }, index) => (
                            <Card key={title}>
                                <CardContent className="flex gap-4 p-5">
                                    <span
                                        className="bg-blue-600 text-white flex size-10 shrink-0 items-center justify-center rounded-full font-bold"
                                        aria-hidden="true"
                                    >
                                        {index + 1}
                                    </span>
                                    <div>
                                        <h3 className="font-archivo font-bold tracking-tight">
                                            {title}
                                        </h3>
                                        <p className="text-muted-foreground mt-1 text-sm text-pretty">
                                            {description}
                                        </p>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                </section>

                <section
                    aria-labelledby="why-try-heading"
                    className="space-y-8"
                >
                    <div className="max-w-2xl space-y-4">
                        <SectionEyebrow>Dla kogo jest ta strona</SectionEyebrow>
                        <h2
                            id="why-try-heading"
                            className="font-archivo text-3xl font-bold tracking-tight text-balance"
                        >
                            Dla osób, które chcą najpierw sprawdzić egzamin w
                            praktyce
                        </h2>
                        <p className="text-muted-foreground text-pretty">
                            Zamiast zaczynać od formularza, możesz najpierw zobaczyć
                            format egzaminu, jasne zasady i naturalny krok do
                            dalszej nauki.
                        </p>
                    </div>

                    <div className="grid gap-4 md:grid-cols-3">
                        {featureCards.map(({ icon: Icon, title, description }) => (
                            <Card key={title} className="h-full">
                                <CardContent className="space-y-4 p-5">
                                    <span
                                        className="bg-blue-600/10 text-info-text flex size-11 items-center justify-center rounded-xl"
                                        aria-hidden="true"
                                    >
                                        <Icon className="size-5" />
                                    </span>
                                    <div className="space-y-2">
                                        <h3 className="font-archivo text-lg font-bold tracking-tight">
                                            {title}
                                        </h3>
                                        <p className="text-muted-foreground text-sm text-pretty">
                                            {description}
                                        </p>
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                </section>

                <section
                    aria-labelledby="included-heading"
                    className="bg-ink text-ink-foreground -mx-4 rounded-none px-4 py-12 sm:-mx-10 sm:rounded-3xl sm:px-10 lg:-mx-0 lg:px-12"
                >
                    <div className="grid gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1fr)] lg:items-center">
                        <div className="space-y-4">
                            <Badge
                                className="bg-white/10 text-white"
                                showIcon={false}
                            >
                                Bezpieczny pierwszy krok
                            </Badge>
                            <h2
                                id="included-heading"
                                className="font-archivo text-3xl font-bold tracking-tight text-balance"
                            >
                                Co dostajesz przed rejestracją?
                            </h2>
                            <p className="text-ink-foreground/80 text-pretty">
                                Pierwsze podejście testowe pomaga sprawdzić, czy taki sposób
                                nauki Ci odpowiada. Pełna teoria, powtórki,
                                historia błędów i kolejne tryby nauki mogą być
                                dostępne w subskrypcji.
                            </p>
                        </div>

                        <ul className="grid gap-4 text-sm sm:grid-cols-3 lg:grid-cols-1">
                            {benefits.map((benefit) => (
                                <li
                                    key={benefit}
                                    className="flex gap-3 rounded-2xl bg-white/10 p-4"
                                >
                                    <Sparkles
                                        className="mt-0.5 size-5 shrink-0 text-white"
                                        aria-hidden="true"
                                    />
                                    <span>{benefit}</span>
                                </li>
                            ))}
                        </ul>
                    </div>
                </section>

                <section
                    aria-labelledby="exam-topics-heading"
                    className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(280px,380px)] lg:items-start"
                >
                    <div className="space-y-4">
                        <SectionEyebrow>Zakres teorii</SectionEyebrow>
                        <h2
                            id="exam-topics-heading"
                            className="font-archivo text-3xl font-bold tracking-tight text-balance"
                        >
                            Egzamin sprawdza nie tylko znaki, ale też decyzje na
                            drodze
                        </h2>
                        <p className="text-muted-foreground max-w-2xl text-pretty">
                            Dobre przygotowanie powinno obejmować zasady ruchu,
                            pierwszeństwo, bezpieczeństwo, sytuacje awaryjne i
                            pytania specjalistyczne dla wybranej kategorii.
                        </p>

                        <ul className="grid gap-3 pt-2 text-sm sm:grid-cols-2">
                            <CheckItem>Znaki i sygnały drogowe</CheckItem>
                            <CheckItem>Pierwszeństwo i skrzyżowania</CheckItem>
                            <CheckItem>
                                Bezpieczeństwo pieszych i rowerzystów
                            </CheckItem>
                            <CheckItem>
                                Technika jazdy i sytuacje awaryjne
                            </CheckItem>
                            <CheckItem>
                                Dokumenty, formalności i odpowiedzialność
                            </CheckItem>
                            <CheckItem>
                                Pytania specjalistyczne dla kategorii
                            </CheckItem>
                        </ul>
                    </div>

                    <Card className="bg-sky border-blue-600/15">
                        <CardContent className="space-y-5 p-6">
                            <div className="flex items-start gap-4">
                                <span
                                    className="bg-blue-600 text-white flex size-11 shrink-0 items-center justify-center rounded-xl"
                                    aria-hidden="true"
                                >
                                    <BookOpenCheck className="size-5" />
                                </span>
                                <div>
                                    <h3 className="font-archivo text-lg font-bold tracking-tight">
                                        Po teście warto uczyć się z błędów
                                    </h3>
                                    <p className="text-muted-foreground mt-1 text-sm text-pretty">
                                        Sam wynik mówi, czy test został zaliczony.
                                        Pełna nauka powinna dodatkowo pokazać,
                                        dlaczego dana odpowiedź była poprawna.
                                    </p>
                                </div>
                            </div>
                            <Button asChild className="w-full sm:w-fit">
                                <Link href="/rejestracja?next=%2Fplatnosci%2Fcennik%23teoria">
                                    Odblokuj pełną naukę teorii
                                    <LockKeyhole
                                        className="size-4"
                                        aria-hidden="true"
                                    />
                                </Link>
                            </Button>
                        </CardContent>
                    </Card>
                </section>

                <section aria-labelledby="faq-heading" className="space-y-8">
                    <div className="max-w-2xl space-y-4">
                        <SectionEyebrow>Najczęstsze pytania</SectionEyebrow>
                        <h2
                            id="faq-heading"
                            className="font-archivo text-3xl font-bold tracking-tight text-balance"
                        >
                            Krótko o egzaminie teoretycznym
                        </h2>
                    </div>

                    <div className="grid gap-4 md:grid-cols-3">
                        {faqItems.map(({ question, answer }) => (
                            <Card key={question} className="h-full">
                                <CardContent className="space-y-3 p-5">
                                    <FileQuestion
                                        className="text-info-text size-6"
                                        aria-hidden="true"
                                    />
                                    <h3 className="font-archivo font-bold tracking-tight text-pretty">
                                        {question}
                                    </h3>
                                    <p className="text-muted-foreground text-sm text-pretty">
                                        {answer}
                                    </p>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                </section>

                <section
                    aria-labelledby="final-cta-heading"
                    className="bg-sky rounded-3xl border px-5 py-8 sm:px-8 lg:px-10"
                >
                    <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                        <div className="max-w-2xl space-y-3">
                            <GraduationCap
                                className="text-info-text size-8"
                                aria-hidden="true"
                            />
                            <h2
                                id="final-cta-heading"
                                className="font-archivo text-2xl font-bold tracking-tight text-balance"
                            >
                                Chcesz przejść dalej niż jedno próbne podejście?
                            </h2>
                            <p className="text-muted-foreground text-pretty">
                                Załóż konto, aby kontynuować naukę, wrócić do
                                teorii i przejść do planu, który odblokowuje
                                pełne funkcje przygotowania do egzaminu.
                            </p>
                        </div>
                        <div className="flex flex-col gap-3 sm:flex-row lg:shrink-0">
                            <Button asChild>
                                <Link href="/rejestracja?next=%2Fplatnosci%2Fcennik%23teoria">
                                    Załóż konto i kontynuuj
                                </Link>
                            </Button>
                            <Button variant="outline" asChild>
                                <Link href="/szkoly-jazdy">
                                    Znajdź szkołę jazdy
                                </Link>
                            </Button>
                        </div>
                    </div>
                </section>
            </div>
        </>
    );
}
