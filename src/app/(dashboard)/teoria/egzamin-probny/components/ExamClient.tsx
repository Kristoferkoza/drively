'use client';

import { useRouter } from 'next/navigation';

import { useExamSession } from '../hooks/useExamSession';
import { ExamErrorState } from './ExamErrorState';
import { ExamLoadingState } from './ExamLoadingState';
import { ExamQuestionCard } from './ExamQuestionCard';
import { ExamResultView } from './ExamResultView';
import { ExamSessionHeader } from './ExamSessionHeader';

export const ExamClient = () => {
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
        questionRemainingSeconds,
        globalRemainingSeconds,
        progress,
        setSelectedAnswer,
        clearSelectedAnswer,
        startNewSession,
        submitAnswer,
    } = useExamSession();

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
                onBack={() => router.push('/teoria')}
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
                questionRemainingSeconds={questionRemainingSeconds}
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
