'use client';

import { useRouter } from 'next/navigation';

import { publicExamSessionClient } from '@/app/(dashboard)/teoria/egzamin-probny/api/examSessionClient';
import { ExamErrorState } from '@/app/(dashboard)/teoria/egzamin-probny/components/ExamErrorState';
import { ExamLoadingState } from '@/app/(dashboard)/teoria/egzamin-probny/components/ExamLoadingState';
import { ExamQuestionCard } from '@/app/(dashboard)/teoria/egzamin-probny/components/ExamQuestionCard';
import { ExamResultView } from '@/app/(dashboard)/teoria/egzamin-probny/components/ExamResultView';
import { ExamSessionHeader } from '@/app/(dashboard)/teoria/egzamin-probny/components/ExamSessionHeader';
import { useExamSession } from '@/app/(dashboard)/teoria/egzamin-probny/hooks/useExamSession';
import { createNextPathHref } from '@/lib/auth/next-path';
import { authRoutes, getTheoryUnlockPath, publicRoutes } from '@/lib/routes';

import { GuestExamLimitState } from './GuestExamLimitState';

interface GuestTheoryExamClientProps {
    licenseCategoryCode: string;
}

const guestExamStorageScope = 'guest';
const theoryUnlockPath = getTheoryUnlockPath();

const isGuestDailyLimitError = (error: string): boolean => {
    const normalizedError = error.toLowerCase();

    return (
        normalizedError.includes('limit') ||
        normalizedError.includes('dziennie') ||
        normalizedError.includes('dzienne')
    );
};

export const GuestTheoryExamClient = ({
    licenseCategoryCode,
}: GuestTheoryExamClientProps) => {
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
    } = useExamSession({
        licenseCategoryCode,
        apiClient: publicExamSessionClient,
        storageScope: guestExamStorageScope,
    });

    if (loading) {
        return <ExamLoadingState />;
    }

    if (error && !session) {
        if (isGuestDailyLimitError(error)) {
            return <GuestExamLimitState />;
        }

        return <ExamErrorState error={error} onRetry={startNewSession} />;
    }

    if (!session) {
        return null;
    }

    if (session.status !== 'in-progress' || !currentQuestion) {
        return (
            <ExamResultView
                session={session}
                onRestart={() =>
                    router.push(
                        createNextPathHref(
                            authRoutes.register.format(),
                            theoryUnlockPath,
                        ),
                    )
                }
                onBack={() => router.push(publicRoutes.theoryExam.format())}
                restartLabel="Kontynuuj naukę"
                backLabel="Wróć do opisu egzaminu"
                restartIcon="continue"
            />
        );
    }

    return (
        <section className="space-y-4" aria-label="Darmowy egzamin próbny">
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
