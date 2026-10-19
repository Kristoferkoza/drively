import Link from 'next/link';

import { ArrowRight, Check } from 'lucide-react';

import { ExamPreview, PageHero } from '@/components/marketing';
import { Button } from '@/components/ui/button';

import { authRoutes, publicRoutes } from '@/lib/routes';
import {
    ACCOUNT_PROMISE,
    theoryExamFacts,
    theoryExamPreviewFacts,
} from '@/lib/theory-exam-facts';

const trustPoints = [
    'Pytania z katalogu egzaminu państwowego',
    'Twój kurs w szkole jazdy',
    'Harmonogram jazd i postęp',
];

const heroExamPreview = {
    meta: `Pytanie 7 z ${theoryExamFacts.totalQuestions} · Znaki i przepisy`,
    progress: 7 / theoryExamFacts.totalQuestions,
    timer: '24:12',
    question:
        'Czy zabrania się wyprzedzania pojazdu silnikowego bezpośrednio przed przejściem dla pieszych i na nim?',
    answers: [
        { text: 'Tak', correct: true },
        { text: 'Nie' },
        { text: 'Tylko w obszarze zabudowanym' },
    ],
    facts: theoryExamPreviewFacts,
};

export const HeroSection = () => (
    <PageHero
        eyebrow="Platforma do nauki na prawo jazdy"
        title={
            <>
                Zdobądź prawo jazdy -{' '}
                <span className="text-info-text">
                    wszystko w jednym miejscu.
                </span>
            </>
        }
        lede={`Teoria na pytaniach z urzędowego katalogu, Twój kurs w szkole jazdy, harmonogram jazd i postęp nauki - od pierwszego pytania po odbiór prawa jazdy. ${ACCOUNT_PROMISE}`}
        actions={
            <>
                <Button asChild icon={ArrowRight} iconPosition="end">
                    <Link href={authRoutes.register.format()}>
                        Załóż darmowe konto
                    </Link>
                </Button>
                <Button variant="outline" asChild>
                    <Link href={publicRoutes.theoryExam.format()}>
                        Sprawdź egzamin teoretyczny
                    </Link>
                </Button>
            </>
        }
        footnote={
            <ul className="flex flex-wrap gap-x-6 gap-y-3 border-t border-blue-600/10 pt-7">
                {trustPoints.map((point) => (
                    <li
                        key={point}
                        className="text-muted-foreground flex items-center gap-2 text-sm"
                    >
                        <span
                            className="flex size-5 shrink-0 items-center justify-center rounded-full bg-blue-600/10"
                            aria-hidden="true"
                        >
                            <Check
                                className="text-info-text size-3"
                                strokeWidth={3}
                            />
                        </span>
                        {point}
                    </li>
                ))}
            </ul>
        }
        preview={<ExamPreview {...heroExamPreview} />}
    />
);
