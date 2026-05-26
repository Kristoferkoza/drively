'use client';

import Link from 'next/link';

import {
    AlertCircle,
    ArrowRight,
    CheckCircle2,
    ClipboardList,
    RotateCcw,
} from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { TheoryAnswerOptions } from '../components/TheoryAnswerOptions';
import { TheoryFeedbackPanel } from '../components/TheoryFeedbackPanel';
import { TheoryQuestionCard } from '../components/TheoryQuestionCard';
import { TheoryQuizError } from '../components/TheoryQuizError';
import { useTheoryQuestionFlow } from '../hooks/useTheoryQuestionFlow';
import type { AnswerKey, MistakeQuestion } from '../lib/mistakes';
import {
    submitMistakeAnswerAction,
    type MistakeAnswerResult,
} from './actions';

interface MistakesQuizClientProps {
    initialMistakes: MistakeQuestion[];
}

const scopeLabels: Record<MistakeQuestion['scope'], string> = {
    basic: 'Pytanie podstawowe',
    specialist: 'Pytanie specjalistyczne',
};

const dateFormatter = new Intl.DateTimeFormat('pl-PL', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
});

const formatDate = (value?: string): string => {
    if (!value) return 'Nieznana data';

    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return 'Nieznana data';

    return dateFormatter.format(date);
};

const getAnswerLabel = (
    question: MistakeQuestion,
    key: AnswerKey | null,
): string => {
    if (!key) return 'Brak odpowiedzi';

    return question.options.find((option) => option.key === key)?.label ?? key;
};

export const MistakesQuizClient = ({
    initialMistakes,
}: MistakesQuizClientProps) => {
    const quiz = useTheoryQuestionFlow<
        MistakeQuestion,
        AnswerKey,
        MistakeAnswerResult
    >({
        initialQuestions: initialMistakes,
        submitAnswer: (question, selectedAnswer) =>
            submitMistakeAnswerAction(question.sourceQuestionId, selectedAnswer),
        shouldRemoveQuestion: (result) => result.resolved,
    });

    const currentQuestion = quiz.currentQuestion;

    if (!currentQuestion) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>Nie masz aktualnych błędów do powtórzenia.</CardTitle>
                    <CardDescription>
                        Pytania znikają z tej listy, gdy odpowiesz na nie poprawnie
                        w quizie albo w kolejnym egzaminie próbnym.
                    </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-3">
                    <Button asChild>
                        <Link href="/teoria/egzamin-probny">Rozpocznij egzamin</Link>
                    </Button>
                    <Button asChild variant="outline">
                        <Link href="/teoria">Wróć do teorii</Link>
                    </Button>
                </CardContent>
            </Card>
        );
    }

    const selectedLabel = getAnswerLabel(currentQuestion, quiz.selectedAnswer);
    const correctLabel = quiz.result
        ? getAnswerLabel(currentQuestion, quiz.result.correctAnswer)
        : null;
    const explanation = quiz.result?.explanation?.trim();

    return (
        <div className="space-y-4">
            <TheoryQuestionCard
                badges={
                    <>
                        <Badge variant="destructive">Twoje błędy</Badge>
                        <Badge variant="default" showIcon={false}>
                            {quiz.progressLabel}
                        </Badge>
                        <Badge variant="default" showIcon={false}>
                            {scopeLabels[currentQuestion.scope]}
                        </Badge>
                        <Badge variant="default" showIcon={false}>
                            {currentQuestion.points} pkt
                        </Badge>
                    </>
                }
                title={currentQuestion.text}
                description={
                    <>Ostatni błąd: {formatDate(currentQuestion.lastAnsweredAt)}</>
                }
            >
                <TheoryAnswerOptions
                    options={currentQuestion.options}
                    selectedAnswer={quiz.selectedAnswer}
                    correctAnswer={quiz.result?.correctAnswer}
                    disabled={!!quiz.result || quiz.isPending}
                    onSelect={quiz.handleSelectAnswer}
                />

                {quiz.error && <TheoryQuizError message={quiz.error} />}

                {quiz.result && (
                    <TheoryFeedbackPanel
                        isCorrect={quiz.result.isCorrect}
                        correctTitle="Dobra odpowiedź — pytanie znika z Twoich błędów."
                        wrongTitle="Jeszcze nie. To pytanie zostaje w Twoich błędach."
                        selectedAnswerKey={quiz.result.selectedAnswer}
                        selectedAnswerLabel={selectedLabel}
                        correctAnswerKey={quiz.result.correctAnswer}
                        correctAnswerLabel={correctLabel}
                        explanation={explanation}
                    />
                )}

                <div className="flex flex-wrap gap-3">
                    {!quiz.result ? (
                        <Button onClick={quiz.handleSubmit} disabled={quiz.isPending}>
                            {quiz.isPending ? 'Sprawdzanie...' : 'Sprawdź odpowiedź'}
                        </Button>
                    ) : (
                        <Button onClick={quiz.handleNext}>
                            {quiz.result.resolved ? (
                                <>
                                    Następne pytanie
                                    <ArrowRight className="size-4" />
                                </>
                            ) : (
                                <>
                                    Spróbuj kolejnego
                                    <RotateCcw className="size-4" />
                                </>
                            )}
                        </Button>
                    )}

                    <Button asChild variant="outline">
                        <Link href="/teoria/egzamin-probny">Pełny egzamin próbny</Link>
                    </Button>
                </div>
            </TheoryQuestionCard>

            <Card>
                <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-3">
                        <div className="bg-muted text-muted-foreground flex size-10 shrink-0 items-center justify-center rounded-xl">
                            {quiz.result?.isCorrect ? (
                                <CheckCircle2 className="size-5" />
                            ) : quiz.result ? (
                                <AlertCircle className="size-5" />
                            ) : (
                                <ClipboardList className="size-5" />
                            )}
                        </div>
                        <div>
                            <p className="font-bold">Jak działa ten tryb?</p>
                            <p className="text-muted-foreground text-sm">
                                Widzisz pytania, w których Twoja ostatnia odpowiedź
                                była błędna. Gdy odpowiesz poprawnie, backend zapisuje
                                poprawkę i usuwa pytanie z aktywnych błędów.
                            </p>
                        </div>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
};
