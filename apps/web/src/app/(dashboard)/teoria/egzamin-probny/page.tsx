import type { Metadata } from 'next';

import { DashboardHeader } from '@/components/DashboardHeader';
import { QuestionSourceNote } from '@/components/theory/QuestionSourceNote';

import { getTheoryDashboardPath } from '@/lib/routes';

import { isAcceleratedExamRequested } from '../lib/accelerated-exam';
import { getRequestedExamSessionId } from '../lib/exam-start';
import {
    getTheoryLicenseCategories,
    resolveTheoryLicenseCategoryCodeFromSearchParams,
} from '../lib/license-categories';
import { ExamClient } from './components/ExamClient';

export const metadata: Metadata = {
    title: 'Egzamin próbny',
    description: 'Rozwiąż pełny egzamin próbny w warunkach zbliżonych do WORD',
};

interface ExamSessionPageProps {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}

const ExamSessionPage = async ({ searchParams }: ExamSessionPageProps) => {
    const resolvedSearchParams = await searchParams;
    const licenseCategories = await getTheoryLicenseCategories();
    const selectedLicenseCategoryCode =
        resolveTheoryLicenseCategoryCodeFromSearchParams(
            resolvedSearchParams,
            licenseCategories,
        );

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Egzamin próbny"
                description="32 pytania · 25 minut · warunki zbliżone do egzaminu"
                backLinkHref={getTheoryDashboardPath(
                    selectedLicenseCategoryCode,
                )}
                backLinkText="Wróć do teorii"
            />

            <ExamClient
                key={selectedLicenseCategoryCode}
                licenseCategoryCode={selectedLicenseCategoryCode}
                accelerated={isAcceleratedExamRequested(resolvedSearchParams)}
                requestedSessionId={getRequestedExamSessionId(
                    resolvedSearchParams,
                )}
            />

            <QuestionSourceNote />
        </div>
    );
};

export default ExamSessionPage;
