'use client';

import Link from 'next/link';

import { ArrowRight, RotateCcw } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { TheoryPracticeSessionView } from '../components/TheoryPracticeSessionView';
import { useTheoryQuestionFlow } from '../hooks/useTheoryQuestionFlow';
import type { AnswerKey, MistakeQuestion } from '../lib/mistakes';
import { theoryQuestionScopeLabels } from '../lib/question-format';
import { submitMistakeAnswerAction, type MistakeAnswerResult } from './actions';

interface MistakesQuizClientProps {
    initialMistakes: MistakeQuestion[];
    licenseCategoryCode: string;
}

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

const getNextButtonLabel = (result: MistakeAnswerResult) =>
    result.resolved ? (
        <>
            Następne pytanie
            <ArrowRight className="size-4 shrink-0" />
        </>
    ) : (
        <>
            Spróbuj kolejnego
            <RotateCcw className="size-4 shrink-0" />
        </>
    );

export const MistakesQuizClient = ({
    initialMistakes,
    licenseCategoryCode,
}: MistakesQuizClientProps) => {
    const quiz = useTheoryQuestionFlow<
        MistakeQuestion,
        AnswerKey,
        MistakeAnswerResult
    >({
        initialQuestions: initialMistakes,
        submitAnswer: (question, selectedAnswer) =>
            submitMistakeAnswerAction(
                question.sourceQuestionId,
                selectedAnswer,
                licenseCategoryCode,
            ),
        shouldRemoveQuestion: (result) => result.resolved,
    });

    const currentQuestion = quiz.currentQuestion;

    if (!currentQuestion) {
        return (
            <Card>
                <CardHeader>
                    <CardTitle>
                        Nie masz aktualnych błędów do powtórzenia.
                    </CardTitle>
                    <CardDescription>
                        Pytania znikają z tej listy, gdy odpowiesz na nie
                        poprawnie w quizie albo w kolejnym egzaminie próbnym.
                    </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-3">
                    <Button asChild>
                        <Link
                            href={`/teoria/egzamin-probny?licenseCategory=${licenseCategoryCode}`}
                        >
                            Rozpocznij egzamin
                        </Link>
                    </Button>
                    <Button asChild variant="outline">
                        <Link
                            href={`/teoria?licenseCategory=${licenseCategoryCode}`}
                        >
                            Wróć do teorii
                        </Link>
                    </Button>
                </CardContent>
            </Card>
        );
    }

    return (
        <TheoryPracticeSessionView
            question={currentQuestion}
            badges={
                <>
                    <Badge variant="destructive">Twoje błędy</Badge>
                    <Badge showIcon={false}>{quiz.progressLabel}</Badge>
                    <Badge showIcon={false}>
                        {theoryQuestionScopeLabels[currentQuestion.scope]}
                    </Badge>
                    <Badge showIcon={false}>{currentQuestion.points} pkt</Badge>
                </>
            }
            description={
                <>Ostatni błąd: {formatDate(currentQuestion.lastAnsweredAt)}</>
            }
            selectedAnswer={quiz.selectedAnswer}
            result={quiz.result}
            error={quiz.error}
            isPending={quiz.isPending}
            correctFeedbackTitle="Dobra odpowiedź — pytanie znika z Twoich błędów."
            wrongFeedbackTitle="Jeszcze nie. To pytanie zostaje w Twoich błędach."
            nextButtonLabel={getNextButtonLabel}
            secondaryAction={
                <Button asChild variant="outline">
                    <Link
                        href={`/teoria/egzamin-probny?licenseCategory=${licenseCategoryCode}`}
                    >
                        Pełny egzamin próbny
                    </Link>
                </Button>
            }
            actionsClassName="gap-3"
            onSelectAnswer={quiz.handleSelectAnswer}
            onSubmitAnswer={quiz.handleSubmit}
            onNextQuestion={quiz.handleNext}
        />
    );
};
