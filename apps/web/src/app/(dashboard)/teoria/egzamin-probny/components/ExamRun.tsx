'use client';

import type { ComponentProps, ReactNode } from 'react';

import { EmptyStateAction } from '@/components/EmptyState';
import { ErrorState } from '@/components/ErrorState';
import { LoadingState } from '@/components/LoadingState';

import type { useExamSession } from '../hooks/use-exam-session';
import { ExamQuestionStep } from './ExamQuestionStep';
import { ExamResultView } from './ExamResultView';

interface ExamRunProps {
    exam: ReturnType<typeof useExamSession>;
    result: Omit<ComponentProps<typeof ExamResultView>, 'session'>;
    /** A failed start the caller explains itself (the guest's daily limit); null falls back to the retry. */
    setupError?: (error: string) => ReactNode;
    notice?: string | null;
    label?: string;
}

// One run of the mock exam, from loading to the result; the signed-in and the
// guest exam differ only in what they pass here.
export const ExamRun = ({
    exam,
    result,
    setupError,
    notice,
    label,
}: ExamRunProps) => {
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
            setupError?.(error) ?? (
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
            )
        );
    }

    if (!session) {
        return null;
    }

    if (session.status !== 'in-progress' || !currentQuestion) {
        return <ExamResultView session={session} {...result} />;
    }

    return (
        <section className="space-y-4" aria-label={label}>
            {notice && (
                <p
                    role="status"
                    className="border-primary/30 bg-primary/10 rounded-lg border p-4 text-sm"
                >
                    {notice}
                </p>
            )}

            <ExamQuestionStep exam={exam} />
        </section>
    );
};
