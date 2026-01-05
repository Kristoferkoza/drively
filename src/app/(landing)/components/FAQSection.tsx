import {
    Accordion,
    AccordionContent,
    AccordionItem,
    AccordionTrigger,
} from '@/components/ui/accordion';

import { SectionHeader } from './SectionHeader';

interface Faq {
    question: string;
    answer: string;
}

const faqs: Faq[] = [
    {
        question: 'Czy aplikacja jest naprawdę darmowa?',
        answer: 'Tak! Podstawowa wersja Drively jest całkowicie darmowa i zawiera wszystkie pytania egzaminacyjne oraz pełne śledzenie postępów. Opcjonalnie możesz dokupić dodatkowe materiały edukacyjne, ale nie są one wymagane do zdania egzaminu.',
    },
    {
        question: 'Czy pytania są aktualne?',
        answer: 'Absolutnie. Nasza baza pytań jest regularnie aktualizowana zgodnie z oficjalnymi materiałami WORD. Wszystkie pytania odpowiadają standardom egzaminu teoretycznego na prawo jazdy kategorii B w 2025 roku.',
    },
    {
        question: 'Jak działają symulacje egzaminu?',
        answer: 'Symulacje są identyczne z prawdziwym egzaminem: 32 pytania, limit 25 minut, oficjalna punktacja (20-26 punktów, pytania tak/nie i wielokrotnego wyboru). Dzięki temu będziesz dokładnie wiedzieć, czego się spodziewać.',
    },
    {
        question: 'Czy mogę korzystać z aplikacji na telefonie?',
        answer: 'Tak! Drively działa w przeglądarce na każdym urządzeniu - telefonie, tablecie i komputerze. Twój postęp synchronizuje się automatycznie między urządzeniami.',
    },
    {
        question: 'Ile czasu potrzebuję na przygotowanie się do egzaminu?',
        answer: 'To zależy od Twojego tempa nauki. Większość użytkowników przechodzi przez całą teorię w 2-4 tygodnie, ćwicząc po 30-60 minut dziennie. Aplikacja pokazuje Twój postęp i podpowiada, kiedy jesteś gotowy do egzaminu.',
    },
];

export const FAQSection = () => {
    return (
        <section
            id="faq"
            className="bg-background space-y-16 px-4 py-20 md:px-10 lg:px-16"
        >
            <SectionHeader
                title="Często zadawane pytania"
                description="Masz pytania? Mamy odpowiedzi!"
            />

            <div className="mx-auto max-w-3xl">
                <Accordion type="single" collapsible className="space-y-4">
                    {faqs.map(({ question, answer }, index) => (
                        <AccordionItem
                            key={index}
                            value={`item-${index}`}
                            className="bg-card border-border data-[state=open]:shadow-card rounded-xl border px-6"
                        >
                            <AccordionTrigger className="text-foreground py-5 text-left hover:no-underline">
                                {question}
                            </AccordionTrigger>
                            <AccordionContent className="text-muted-foreground pb-5">
                                {answer}
                            </AccordionContent>
                        </AccordionItem>
                    ))}
                </Accordion>
            </div>
        </section>
    );
};
