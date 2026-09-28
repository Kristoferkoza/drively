'use client';

import { useRouter } from 'next/navigation';

import { EmptyStateAction } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { LoadingState } from '@/components/LoadingState';

import { getTheoryDashboardPath } from '@/lib/routes';

import { useExamSession } from '../hooks/use-exam-session';
import { ExamQuestionCard } from './ExamQuestionCard';
import { ExamResultView } from './ExamResultView';
import { ExamSessionHeader } from './ExamSessionHeader';

interface ExamClientProps {
    licenseCategoryCode: string;
    accelerated: boolean;
}

export const ExamClient = ({
    licenseCategoryCode,
    accelerated,
}: ExamClientProps) => {
    const router = useRouter();

    const {
        session,
        currentQuestion,
        selectedAnswer,
        loading,
        submitting,
        error,
        phase,
        canAnswer,
        questionNumber,
        phaseRemainingSeconds,
        globalRemainingSeconds,
        progress,
        setSelectedAnswer,
        clearSelectedAnswer,
        startNewSession,
        submitAnswer,
    } = useExamSession({ licenseCategoryCode, accelerated });

    if (loading) {
        return (
            <LoadingState
                variant="card"
                title="Przygotowuję egzamin"
                description="Ładowanie pytań i konfiguracja sesji..."
            />
        );
    }

    if (error && !session) {
        return (
            <ErrorState
                variant="card"
                title="Nie udało się przygotować egzaminu"
                description={error}
                action={
                    <EmptyStateAction onClick={startNewSession} size="sm">
                        Spróbuj ponownie
                    </EmptyStateAction>
                }
            />
        );
    }

    if (!session) {
        return null;
    }

    if (session.status !== 'in-progress' || !currentQuestion) {
        return (
            <ExamResultView
                session={session}
                onRestart={startNewSession}
                onBack={() =>
                    router.push(getTheoryDashboardPath(licenseCategoryCode))
                }
            />
        );
    }

    return (
        <section className="space-y-4">
            <ExamSessionHeader
                questionNumber={questionNumber}
                totalQuestions={session.totalQuestions}
                scope={currentQuestion.scope}
                points={currentQuestion.points}
                phase={phase}
                globalRemainingSeconds={globalRemainingSeconds}
                phaseRemainingSeconds={phaseRemainingSeconds}
                progress={progress}
            />

            <ExamQuestionCard
                question={currentQuestion}
                phase={phase}
                selectedAnswer={selectedAnswer}
                canAnswer={canAnswer}
                submitting={submitting}
                error={error}
                onSelectAnswer={setSelectedAnswer}
                onClearAnswer={clearSelectedAnswer}
                onSubmit={submitAnswer}
            />
        </section>
    );
};
