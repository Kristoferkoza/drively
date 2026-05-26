'use client';

import Link from 'next/link';

import { ArrowRight, BookOpenCheck, RotateCcw } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { TheoryAnswerOptions } from '../../components/TheoryAnswerOptions';
import { TheoryFeedbackPanel } from '../../components/TheoryFeedbackPanel';
import { TheoryQuestionCard } from '../../components/TheoryQuestionCard';
import { TheoryQuizError } from '../../components/TheoryQuizError';
import { useTheoryQuestionFlow } from '../../hooks/useTheoryQuestionFlow';
import type {
    AnswerKey,
    TheoryCategoryQuestion,
} from '../../lib/category-questions';
import {
    submitCategoryPracticeAnswerAction,
    type CategoryPracticeAnswerResult,
} from './actions';

interface CategoryQuizClientProps {
    categoryId: string;
    categoryName: string;
    initialQuestions: TheoryCategoryQuestion[];
    loadErrorMessage?: string;
}

const scopeLabels: Record<TheoryCategoryQuestion['scope'], string> = {
    basic: 'Pytanie podstawowe',
    specialist: 'Pytanie specjalistyczne',
};

const getAnswerLabel = (
    question: TheoryCategoryQuestion,
    key: AnswerKey | null,
): string => {
    if (!key) return 'Brak odpowiedzi';

    return question.options.find((option) => option.key === key)?.label ?? key;
};

export const CategoryQuizClient = ({
    categoryId,
    categoryName,
    initialQuestions,
    loadErrorMessage,
}: CategoryQuizClientProps) => {
    const quiz = useTheoryQuestionFlow<
        TheoryCategoryQuestion,
        AnswerKey,
        CategoryPracticeAnswerResult
    >({
        initialQuestions,
        submitAnswer: (question, selectedAnswer) =>
            submitCategoryPracticeAnswerAction(
                categoryId,
                question.sourceQuestionId,
                selectedAnswer,
            ),
        shouldRemoveQuestion: (result) => result.isCorrect,
    });

    const currentQuestion = quiz.currentQuestion;

    if (!currentQuestion) {
        if (loadErrorMessage) {
            return (
                <Card>
                    <CardHeader>
                        <CardTitle>Nie udało się pobrać pytań.</CardTitle>
                        <CardDescription>{loadErrorMessage}</CardDescription>
                    </CardHeader>
                    <CardContent className="flex flex-wrap gap-3">
                        <Button asChild>
                            <Link href="/teoria">Wróć do teorii</Link>
                        </Button>
                    </CardContent>
                </Card>
            );
        }

        return (
            <Card>
                <CardHeader>
                    <CardTitle>Świetnie, nie ma już pytań do zaliczenia.</CardTitle>
                    <CardDescription>
                        W tej kategorii nie ma aktualnie pytań, które wymagają
                        powtórki. Jeśli odpowiesz błędnie w innym trybie nauki,
                        pytanie może ponownie pojawić się w odpowiedniej kategorii.
                    </CardDescription>
                </CardHeader>
                <CardContent className="flex flex-wrap gap-3">
                    {quiz.hasInitialQuestions && (
                        <Button onClick={quiz.handleRestart} variant="outline">
                            Przećwicz kategorię ponownie
                            <RotateCcw className="size-4" />
                        </Button>
                    )}
                    <Button asChild>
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
                        <Badge variant="default">{categoryName}</Badge>
                        <Badge variant="default" showIcon={false}>
                            {quiz.progressLabel}
                        </Badge>
                        <Badge variant="default" showIcon={false}>
                            {scopeLabels[currentQuestion.scope]}
                        </Badge>
                        <Badge variant="default" showIcon={false}>
                            {currentQuestion.points} pkt
                        </Badge>
                        {currentQuestion.topic && (
                            <Badge variant="pending" showIcon={false}>
                                {currentQuestion.topic}
                            </Badge>
                        )}
                    </>
                }
                title={currentQuestion.text}
                description={
                    <>
                        Wybierz odpowiedź i sprawdź wynik. Backend zapisze Twoją
                        odpowiedź jako postęp nauki.
                    </>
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
                        correctTitle="Dobra odpowiedź — pytanie jest zaliczone w tej sesji nauki."
                        wrongTitle="Jeszcze nie. To pytanie wróci na koniec kolejki i pojawi się w Twoich błędach."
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
                            {quiz.result.isCorrect ? (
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
                        <Link href="/teoria/twoje-bledy">Twoje błędy</Link>
                    </Button>
                </div>
            </TheoryQuestionCard>

            <Card>
                <CardContent className="flex items-start gap-3">
                    <div className="bg-muted text-muted-foreground flex size-10 shrink-0 items-center justify-center rounded-xl">
                        <BookOpenCheck className="size-5" />
                    </div>
                    <div>
                        <p className="font-bold">Jak działa nauka z kategorii?</p>
                        <p className="text-muted-foreground text-sm">
                            Uczysz się tylko pytań z wybranej kategorii. Poprawna
                            odpowiedź zapisuje postęp, a błędna odpowiedź zostaje
                            zapisana jako aktywny błąd do powtórzenia.
                        </p>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
};
