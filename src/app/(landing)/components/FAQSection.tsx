import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from '@/components/ui/accordion';

interface Faq {
    question: string;
    answer: string;
}

const faqs: Faq[] = [
    {
        question: 'Czy aplikacja jest naprawdę darmowa?',
        answer: 'Tak! Dostęp do pełnej bazy pytań egzaminacyjnych i symulacji egzaminu jest bezpłatny. Opcjonalnie możesz dokupić dodatkowe materiały edukacyjne w Strefie Kierowcy, ale nie są one wymagane do zdania egzaminu teorii.',
    },
    {
        question: 'Czy pytania są aktualne?',
        answer: 'Tak. Baza pytań jest regularnie aktualizowana zgodnie z oficjalnymi materiałami WORD. Wszystkie pytania odpowiadają standardom egzaminu teoretycznego na prawo jazdy kategorii B w 2025 roku.',
    },
    {
        question: 'Jak działają symulacje egzaminu?',
        answer: 'Symulacje są identyczne z prawdziwym egzaminem teorii: 32 pytania, limit 25 minut, oficjalna punktacja WORD. Pytania obejmują filmy, zdjęcia i pytania wielokrotnego wyboru — dokładnie tak, jak na prawdziwym teście.',
    },
    {
        question: 'Czy mogę korzystać z aplikacji na telefonie?',
        answer: 'Tak! Traksa działa w przeglądarce na każdym urządzeniu — telefonie, tablecie i komputerze. Twój postęp synchronizuje się automatycznie między urządzeniami.',
    },
    {
        question: 'Ile czasu potrzebuję na przygotowanie?',
        answer: 'To zależy od Twojego tempa nauki. Aplikacja pokazuje Twój postęp w każdej kategorii pytań i podpowiada, kiedy jesteś gotowy do testu. Większość kursantów ćwiczy po 30–60 minut dziennie.',
    },
    {
        question: 'Czy Traksa jest przeznaczona tylko dla kursantów?',
        answer: 'Nie. Traksa ma też panel dla szkół jazdy — do zarządzania kursantami, harmonogramem instruktorów i finansami. Jeśli prowadzisz szkołę, napisz do nas na kontakt@traksa.pl.',
    },
];

export const FAQSection = () => (
    <section id="faq" className="bg-background px-10 py-20 lg:px-16">
        <div className="mx-auto max-w-6xl">
            <div className="grid gap-12 lg:grid-cols-[260px_1fr] lg:gap-20">
                {/* Left: sticky header */}
                <div className="lg:sticky lg:top-24 lg:self-start">
                    <p className="mb-3 text-sm font-bold tracking-widest text-blue-600 uppercase">
                        FAQ
                    </p>
                    <h2 className="mb-4 text-2xl font-bold text-gray-950 md:text-3xl">
                        Często zadawane pytania
                    </h2>
                    <p className="text-muted-foreground text-sm">
                        Masz inne pytania?{' '}
                        <a
                            href="mailto:kontakt@traksa.pl"
                            className="text-blue-600 underline-offset-4 hover:underline"
                        >
                            Napisz do nas.
                        </a>
                    </p>
                </div>

                {/* Right: accordion */}
                <div>
                    <Accordion type="single" collapsible>
                        {faqs.map(({ question, answer }, index) => (
                            <AccordionItem key={index} value={`item-${index}`}>
                                <AccordionTrigger>{question}</AccordionTrigger>
                                <AccordionContent>{answer}</AccordionContent>
                            </AccordionItem>
                        ))}
                    </Accordion>
                </div>
            </div>
        </div>
    </section>
);
