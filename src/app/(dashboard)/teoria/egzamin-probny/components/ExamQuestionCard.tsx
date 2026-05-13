import { AlertTriangle, Clock3 } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

import type {
    MockExamAnswerKey,
    MockExamQuestionPhase,
    MockExamQuestionState,
} from '@/app/(dashboard)/teoria/lib/mock-exam.types';
import { cn } from '@/lib/cn';

import { getAnswerGridClassName } from '../lib/utils';
import { ExamAnswerOption } from './ExamAnswerOption';
import { ExamQuestionMedia } from './ExamQuestionMedia';
import { IconText } from '@/components/IconText';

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
    const submitButtonLabel = submitting
        ? 'Zapisywanie...'
        : phase === 'expired'
          ? 'Czas minął'
          : 'Dalej';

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

                <div className="my-auto space-y-5">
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
                        <IconText
                            icon={Clock3}
                            iconClassName="size-4 text-muted-foreground"
                            className="text-muted-foreground text-sm"
                        >
                            <span>{getTimingLabel(question)}</span>
                        </IconText>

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

                    <div className="grid gap-3 pt-5 sm:flex sm:justify-end">
                        <Button
                            variant="outline"
                            onClick={onClearAnswer}
                            disabled={
                                !canAnswer || submitting || !selectedAnswer
                            }
                            className="w-full sm:w-auto"
                        >
                            Wyczyść wybór
                        </Button>

                        <Button
                            onClick={onSubmit}
                            disabled={!canAnswer}
                            className="w-full sm:w-auto"
                        >
                            {submitButtonLabel}
                        </Button>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
};
