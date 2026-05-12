import { AlertTriangle, Clock3 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

import type {
    MockExamAnswerKey,
    MockExamQuestionPhase,
    MockExamQuestionState,
} from '@/app/(dashboard)/teoria/lib/mock-exam.types';

import { cn } from '@/lib/cn';

import { ExamAnswerOption } from './ExamAnswerOption';
import { ExamQuestionMedia } from './ExamQuestionMedia';

interface ExamQuestionCardProps {
    question: MockExamQuestionState;
    phase: MockExamQuestionPhase;
    selectedAnswer: MockExamAnswerKey | null;
    canAnswer: boolean;
    submitting: boolean;
    error: string | null;
    onSelectAnswer: (answer: MockExamAnswerKey) => void;
    onClearAnswer: () => void;
    onSubmit: () => void;
}

const getTimingLabel = (question: MockExamQuestionState) =>
    question.scope === 'basic'
        ? '20 s na zapoznanie + 15 s na odpowiedź'
        : '50 s na przeczytanie i odpowiedź';

const getAnswerGridClassName = (answersCount: number) =>
    answersCount <= 2 ? 'sm:grid-cols-2' : 'lg:grid-cols-3';

export const ExamQuestionCard = ({
    question,
    phase,
    selectedAnswer,
    canAnswer,
    submitting,
    error,
    onSelectAnswer,
    onClearAnswer,
    onSubmit,
}: ExamQuestionCardProps) => {
    const hasMedia = Boolean(question.media);

    return (
        <Card className="overflow-hidden rounded-lg shadow-sm">
            <CardContent
                className={cn(
                    'grid gap-5 p-4 sm:p-5',
                    hasMedia
                        ? 'xl:grid-cols-[minmax(0,1.08fr)_minmax(360px,0.92fr)] xl:gap-6'
                        : 'mx-auto w-full max-w-4xl',
                )}
            >
                {question.media && (
                    <ExamQuestionMedia
                        media={question.media}
                        className="xl:sticky xl:top-4"
                    />
                )}

                <div className="space-y-5 my-auto">
                    {phase === 'read' && (
                        <div className="flex items-start gap-2 rounded-lg border border-yellow-300 bg-yellow-100 px-4 py-3 text-sm text-gray-900">
                            <AlertTriangle
                                className="size-4 shrink-0 text-yellow-700"
                                aria-hidden="true"
                            />
                            <p>
                                Najpierw zapoznaj się z treścią pytania.
                                Odpowiedzi odblokują się po zakończeniu fazy
                                czytania.
                            </p>
                        </div>
                    )}

                    <div className="space-y-2">
                        <div className="text-muted-foreground flex items-center gap-2 text-sm">
                            <Clock3
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            <span>{getTimingLabel(question)}</span>
                        </div>

                        <h2 className="text-xl leading-tight font-bold">
                            {question.text}
                        </h2>
                    </div>

                    <fieldset
                        className={cn(
                            'grid gap-3',
                            getAnswerGridClassName(question.options.length),
                        )}
                        disabled={!canAnswer}
                    >
                        <legend className="sr-only">Dostępne odpowiedzi</legend>

                        {question.options.map((option) => (
                            <ExamAnswerOption
                                key={option.key}
                                answerKey={option.key}
                                label={option.label}
                                isSelected={selectedAnswer === option.key}
                                disabled={!canAnswer}
                                onSelect={onSelectAnswer}
                            />
                        ))}
                    </fieldset>

                    {error && (
                        <p
                            className="text-destructive text-sm font-bold"
                            role="alert"
                        >
                            {error}
                        </p>
                    )}

                    <div className="flex flex-wrap justify-end gap-3 border-t pt-5">
                        <Button
                            variant="outline"
                            onClick={onClearAnswer}
                            disabled={
                                !canAnswer || submitting || !selectedAnswer
                            }
                        >
                            Wyczyść wybór
                        </Button>

                        <Button
                            onClick={onSubmit}
                            disabled={submitting || phase === 'read'}
                        >
                            {submitting ? 'Zapisywanie...' : 'Dalej'}
                        </Button>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
};
