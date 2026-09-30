'use client';

import { useRouter } from 'next/navigation';

import { EmptyStateAction } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { LoadingState } from '@/components/LoadingState';

import { getTheoryDashboardPath } from '@/lib/routes';

import { getResumedExamModeNotice } from '../../lib/accelerated-exam';
import { useExamSession } from '../hooks/use-exam-session';
import { ExamQuestionStep } from './ExamQuestionStep';
import { ExamResultView } from './ExamResultView';

interface ExamClientProps {
    licenseCategoryCode: string;
    accelerated: boolean;
}

export const ExamClient = ({
    licenseCategoryCode,
    accelerated,
}: ExamClientProps) => {
    const router = useRouter();

    const exam = useExamSession({ licenseCategoryCode, accelerated });
    const { session, currentQuestion, loading, error, startNewSession } = exam;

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

    const resumedModeNotice = getResumedExamModeNotice(
        accelerated,
        session.accelerated,
    );

    return (
        <section className="space-y-4">
            {resumedModeNotice && (
                <p
                    role="status"
                    className="border-primary/30 bg-primary/10 rounded-lg border p-4 text-sm"
                >
                    {resumedModeNotice}
                </p>
            )}

            <ExamQuestionStep exam={exam} />
        </section>
    );
};
