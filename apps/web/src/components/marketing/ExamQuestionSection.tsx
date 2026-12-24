'use client';

import { useState } from 'react';
import Link from 'next/link';

import { Heading } from '@/components/Heading';
import { OtherCar, Pedestrian, TrainingCar, Zebra } from '@/components/road';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import { cn } from '@/lib/cn';
import { publicRoutes } from '@/lib/routes';
import { theoryExamFacts } from '@/lib/theory-exam-facts';

import styles from './exam-question.module.css';

const POINTS = 3;
const ANSWERS = [
    { key: 'yes', label: 'Tak', correct: false },
    { key: 'no', label: 'Nie', correct: true },
] as const;

type Answer = (typeof ANSWERS)[number];

/** What the driver cannot see is drawn only after the answer, like the explanation. */
const CrossingScene = ({ revealed }: { revealed: boolean }) => (
    <svg
        viewBox="0 0 640 480"
        preserveAspectRatio="xMidYMid slice"
        className="size-full"
        role="img"
        aria-label="Widok z góry: jednokierunkowa droga z dwoma pasami. Na lewym pasie auto stoi przed przejściem dla pieszych, prawym nadjeżdża auto nauki jazdy, a przy przejściu czeka pieszy."
    >
        <rect
            x="-200"
            y="-200"
            width="1040"
            height="880"
            className="fill-pavement"
        />
        <rect
            x="-200"
            y="110"
            width="1040"
            height="260"
            className="fill-road"
        />
        <path
            d="M-200 110H840 M-200 370H840"
            className="stroke-kerb"
            strokeWidth="6"
        />
        <path
            d="M-184 240H440 M616 240H840"
            className="stroke-road-line"
            strokeWidth="5"
            strokeDasharray="56 40"
        />
        <path d="M446 114V366" className="stroke-road-line" strokeWidth="9" />
        <Zebra x={472} y={113} width={120} height={254} />
        {/* Tangents from the driver's eye past the standing car: everything between them is hidden. */}
        <path
            d="M303 151V205H427L1122 0V-200H728Z"
            className={cn(
                'fill-yellow-500/30 transition-opacity delay-500 duration-500',
                !revealed && 'opacity-0',
            )}
        />
        <path
            d="M132 292L427 205L840 83 M132 292L303 151L486 0"
            className={cn(
                'stroke-yellow-500 transition-opacity delay-500 duration-500',
                !revealed && 'opacity-0',
            )}
            strokeWidth="2.5"
            fill="none"
        />
        <g
            className={cn(
                styles.questionPedestrian,
                revealed && styles.questionPedestrianCrossing,
            )}
        >
            <Pedestrian />
        </g>
        <g transform="translate(365 178)">
            <OtherCar />
        </g>
        <g transform="translate(120 305)">
            <TrainingCar />
        </g>
    </svg>
);

interface ExamQuestionSectionProps {
    className?: string;
}

/** One real question the reader can answer, with the reason drawn into the scene. */
export const ExamQuestionSection = ({
    className,
}: ExamQuestionSectionProps) => {
    const [answer, setAnswer] = useState<Answer | null>(null);

    return (
        <section
            aria-labelledby="question-title"
            className={cn(
                'border-border grid border-y lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)]',
                className,
            )}
        >
            <div className="lg:border-border h-72 sm:h-96 lg:h-[38rem] lg:border-r">
                <CrossingScene revealed={answer !== null} />
            </div>

            <div className="flex flex-col justify-center gap-6 px-5 py-12 sm:px-10 lg:py-0 xl:pr-[max(4rem,calc((100vw-80rem)/2+4rem))]">
                <Heading
                    level={2}
                    size="lg"
                    id="question-title"
                    className="max-w-lg leading-tight text-balance"
                >
                    Czy wolno Ci omijać auto, które zatrzymało się, żeby
                    przepuścić pieszego?
                </Heading>
                <p className="text-muted-foreground text-pretty">
                    Pytanie za {POINTS} punkty. Na egzaminie masz 20 sekund na
                    przeczytanie i 15 na odpowiedź.
                </p>

                <div className="flex gap-3">
                    {ANSWERS.map((option) => (
                        <Button
                            key={option.key}
                            variant="outline"
                            aria-pressed={answer?.key === option.key}
                            className={cn(
                                'h-14 flex-1 text-lg sm:max-w-40',
                                answer?.key === option.key &&
                                    'border-primary border-2 font-bold',
                            )}
                            onClick={() => setAnswer(option)}
                        >
                            {option.label}
                        </Button>
                    ))}
                </div>

                <div aria-live="polite" className="min-h-44 max-w-lg space-y-4">
                    {answer && (
                        <>
                            <Badge
                                variant={
                                    answer.correct ? 'success' : 'destructive'
                                }
                            >
                                {answer.correct
                                    ? `Dobrze, ${POINTS} punkty`
                                    : 'Źle, 0 punktów'}
                            </Badge>
                            <p className="text-pretty">
                                Takie omijanie jest zabronione. Stojące auto
                                zasłania pieszego, więc zobaczysz go dopiero
                                wtedy, gdy wyjdzie Ci tuż przed maskę.
                            </p>
                            <Button asChild>
                                <Link
                                    href={publicRoutes.theoryExamStart.format()}
                                >
                                    Rozwiąż cały egzamin:{' '}
                                    {theoryExamFacts.totalQuestions} pytania
                                </Link>
                            </Button>
                        </>
                    )}
                </div>
            </div>
        </section>
    );
};
