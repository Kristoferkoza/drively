import { Heading } from '@/components/Heading';
import { SectionEyebrow } from '@/components/brand';
import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from '@/components/ui/accordion';

import { BRAND_EMAIL, BRAND_NAME } from '@/lib/brand';
import { isModuleEnabled } from '@/lib/feature-flags';
import {
    FULL_MOCK_EXAM_FORMS,
    formatFreeExamAttempts,
} from '@/lib/theory-exam-facts';

interface Faq {
    question: string;
    answer: string;
}

const faqs: Faq[] = [
    {
        question: 'Czy aplikacja jest naprawdę darmowa?',
        // An account without theory access gets 403 on the question bank and the
        // daily free exams, so the paid part is the core of learning theory.
        answer: `Konto i ${formatFreeExamAttempts(FULL_MOCK_EXAM_FORMS)} dziennie są bezpłatne. Nauka bez limitu, cała baza pytań, powtórka błędów i ćwiczenia po kategoriach, wymaga dostępu do nauki teorii.${isModuleEnabled('marketplace') ? ' Materiały w Strefie Kierowcy kupujesz osobno.' : ''}`,
    },
    {
        question: 'Czy pytania są aktualne?',
        answer: `Tak. Baza pytań jest na bieżąco aktualizowana zgodnie z oficjalnymi materiałami WORD. Egzamin teoretyczny ma ten sam format dla wszystkich kategorii prawa jazdy - różni się tylko treść pytań specjalistycznych. Testy próbne w ${BRAND_NAME} korzystają z bazy pytań dla kategorii B.`,
    },
    {
        question: 'Jak działają symulacje egzaminu?',
        answer: 'Symulacje są identyczne z prawdziwym egzaminem teorii: 32 pytania, limit 25 minut, oficjalna punktacja WORD. Pytania obejmują filmy, zdjęcia i pytania wielokrotnego wyboru - dokładnie tak, jak na prawdziwym teście.',
    },
    {
        question: 'Czy mogę korzystać z aplikacji na telefonie?',
        answer: `Tak! ${BRAND_NAME} działa w przeglądarce na każdym urządzeniu - telefonie, tablecie i komputerze. Twój postęp synchronizuje się automatycznie między urządzeniami.`,
    },
    {
        question: 'Ile czasu potrzebuję na przygotowanie?',
        answer: 'To zależy od Twojego tempa nauki. Aplikacja pokazuje Twój postęp w każdej kategorii pytań i podpowiada, kiedy jesteś gotowy do testu. Większość kursantów ćwiczy po 30-60 minut dziennie.',
    },
    {
        question: `Czy ${BRAND_NAME} jest przeznaczona tylko dla kursantów?`,
        answer: `Nie. ${BRAND_NAME} ma też panel dla szkół jazdy - do zarządzania kursantami, harmonogramem instruktorów i finansami. Jeśli prowadzisz szkołę, napisz do nas na ${BRAND_EMAIL}.`,
    },
];

export const FAQSection = () => (
    <section id="faq" className="bg-surface px-10 py-24 lg:px-16">
        <div className="mx-auto max-w-6xl">
            <div className="grid gap-12 lg:grid-cols-[280px_1fr] lg:gap-20">
                {/* Left: header stays at the top of its column */}
                <div className="lg:self-start">
                    <div className="mb-5">
                        <SectionEyebrow>FAQ</SectionEyebrow>
                    </div>
                    <Heading level={2} size="lg" className="mb-4 md:text-4xl">
                        Często zadawane pytania
                    </Heading>
                    <p className="text-muted-foreground text-sm">
                        Masz inne pytania?{' '}
                        <a
                            href={`mailto:${BRAND_EMAIL}`}
                            // An address inside a sentence: padding it would
                            // stretch the line it sits in, so the reach grows
                            // around it instead.
                            className="text-info-text relative underline-offset-4 hover:underline max-sm:after:absolute max-sm:after:-inset-x-2 max-sm:after:-inset-y-[13px] max-sm:after:content-['']"
                        >
                            Napisz do nas.
                        </a>
                    </p>
                </div>

                {/* Right: accordion */}
                <Accordion type="single" collapsible className="space-y-3">
                    {faqs.map(({ question, answer }, index) => (
                        <AccordionItem key={index} value={`item-${index}`}>
                            <AccordionTrigger>{question}</AccordionTrigger>
                            <AccordionContent className="text-muted-foreground">
                                {answer}
                            </AccordionContent>
                        </AccordionItem>
                    ))}
                </Accordion>
            </div>
        </div>
    </section>
);
