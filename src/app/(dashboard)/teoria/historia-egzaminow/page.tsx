import type { Metadata } from 'next';

import { History } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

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
    const attempts = await getExamAttempts(selectedLicenseCategoryCode);

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={History}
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
                limit={attempts.length || 3}
                showFullHistoryLink={false}
            />
        </div>
    );
};

export default TheoryExamHistoryPage;
