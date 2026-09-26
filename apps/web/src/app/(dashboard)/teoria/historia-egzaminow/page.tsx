import type { Metadata } from 'next';

import { DashboardHeader } from '@/components/DashboardHeader';

import { getPaymentAccessSummary } from '@/lib/payments';
import { getTheoryDashboardPath } from '@/lib/routes';

import { TheoryExamAttemptsSection } from '../components/TheoryExamAttemptsSection';
import { getExamAttempts } from '../lib/exam-attempts';
import {
    getTheoryLicenseCategories,
    resolveTheoryLicenseCategoryCodeFromSearchParams,
} from '../lib/license-categories';

export const metadata: Metadata = {
    title: 'Historia egzaminów',
    description: 'Pełna historia Twoich egzaminów próbnych z teorii',
};

interface TheoryExamHistoryPageProps {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}

const TheoryExamHistoryPage = async ({
    searchParams,
}: TheoryExamHistoryPageProps) => {
    const resolvedSearchParams = await searchParams;
    const licenseCategories = await getTheoryLicenseCategories();
    const selectedLicenseCategoryCode =
        resolveTheoryLicenseCategoryCodeFromSearchParams(
            resolvedSearchParams,
            licenseCategories,
        );
    const [attempts, paymentAccess] = await Promise.all([
        getExamAttempts(selectedLicenseCategoryCode),
        getPaymentAccessSummary(),
    ]);

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Historia egzaminów"
                description="Pełna lista zakończonych egzaminów próbnych dla wybranej kategorii prawa jazdy."
                backLinkHref={getTheoryDashboardPath(
                    selectedLicenseCategoryCode,
                )}
                backLinkText="Wróć do teorii"
            />

            <TheoryExamAttemptsSection
                attempts={attempts}
                licenseCategoryCode={selectedLicenseCategoryCode}
                canCreateExamSession={paymentAccess.theory.canCreateExamSession}
                limit={attempts.length || 3}
                showFullHistoryLink={false}
            />
        </div>
    );
};

export default TheoryExamHistoryPage;
