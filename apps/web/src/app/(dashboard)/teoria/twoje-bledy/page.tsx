import type { Metadata } from 'next';

import { DashboardHeader } from '@/components/DashboardHeader';

import { getTheoryDashboardPath } from '@/lib/routes';

import { getMistakeQuestions } from '../lib/mistakes';
import { resolveTheoryQuizAccess } from '../lib/theory-quiz-access';
import { getTheorySummary } from '../lib/theory-summary';
import { MistakesQuizClient } from './MistakesQuizClient';

export const metadata: Metadata = {
    title: 'Twoje błędy',
    description:
        'Rozwiąż ponownie pytania teoretyczne, w których ostatnio wystąpił błąd',
};

interface TheoryMistakesPageProps {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}

const TheoryMistakesPage = async ({
    searchParams,
}: TheoryMistakesPageProps) => {
    const resolvedSearchParams = await searchParams;
    const access = await resolveTheoryQuizAccess(resolvedSearchParams, {
        title: 'Twoje błędy',
        description:
            'Rozwiąż ponownie pytania, w których ostatnio wystąpił błąd',
    });
    if (!access.allowed) return access.paywall;
    const selectedLicenseCategoryCode = access.licenseCategoryCode;

    const [mistakes, summary] = await Promise.all([
        getMistakeQuestions(selectedLicenseCategoryCode),
        getTheorySummary(selectedLicenseCategoryCode),
    ]);

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Twoje błędy"
                description="Rozwiąż ponownie pytania, w których ostatnio wystąpił błąd"
                backLinkHref={getTheoryDashboardPath(
                    selectedLicenseCategoryCode,
                )}
                backLinkText="Wróć do teorii"
            />

            <MistakesQuizClient
                key={selectedLicenseCategoryCode}
                initialMistakes={mistakes}
                mistakesBeyondQuiz={Math.max(
                    0,
                    summary.mistakesCount - mistakes.length,
                )}
                licenseCategoryCode={selectedLicenseCategoryCode}
                canCreateExamSession={access.theoryAccess.canCreateExamSession}
            />
        </div>
    );
};

export default TheoryMistakesPage;
