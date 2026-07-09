'use client';

import { useRouter } from 'next/navigation';

import { getTheoryDashboardPath } from '@/lib/routes';

import { useExamSession } from '../hooks/useExamSession';
import { ExamErrorState } from './ExamErrorState';
import { ExamLoadingState } from './ExamLoadingState';
import { ExamQuestionCard } from './ExamQuestionCard';
import { ExamResultView } from './ExamResultView';
import { ExamSessionHeader } from './ExamSessionHeader';

interface ExamClientProps {
    licenseCategoryCode: string;
}

export const ExamClient = ({ licenseCategoryCode }: ExamClientProps) => {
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
    } = useExamSession({ licenseCategoryCode });

    if (loading) {
        return <ExamLoadingState />;
    }

    if (error && !session) {
        return <ExamErrorState error={error} onRetry={startNewSession} />;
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
