import type { Metadata } from 'next';

import { DashboardHeader } from '@/components/DashboardHeader';
import { QuestionSourceNote } from '@/components/theory/QuestionSourceNote';

import { getPaymentAccessSummary } from '@/lib/payments';

import { ProgressCard } from './components/ProgressCard';
import { TheoryCategoriesSection } from './components/TheoryCategoriesSection';
import { TheoryExamAttemptsSection } from './components/TheoryExamAttemptsSection';
import { TheoryLicenseCategorySelect } from './components/TheoryLicenseCategorySelect';
import { TheoryQuickModesSection } from './components/TheoryQuickModesSection';
import { TheoryAccessCard } from './components/payments/TheoryAccessCard';
import { getTheoryCategories } from './lib/categories';
import { getExamAttempts } from './lib/exam-attempts';
import {
    getTheoryLicenseCategories,
    resolveTheoryLicenseCategoryCodeFromSearchParams,
} from './lib/license-categories';
import { getTheorySummary } from './lib/theory-summary';

export const metadata: Metadata = {
    title: 'Teoria',
    description: 'Ćwicz pytania teoretyczne i zdaj egzamin bez problemów',
};

interface TheoryPageProps {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}

const TheoryPage = async ({ searchParams }: TheoryPageProps) => {
    const resolvedSearchParams = await searchParams;
    const licenseCategories = await getTheoryLicenseCategories();
    const selectedLicenseCategoryCode =
        resolveTheoryLicenseCategoryCodeFromSearchParams(
            resolvedSearchParams,
            licenseCategories,
        );

    const [summary, examAttempts, categories, paymentAccess] =
        await Promise.all([
            getTheorySummary(selectedLicenseCategoryCode),
            getExamAttempts(selectedLicenseCategoryCode),
            getTheoryCategories(selectedLicenseCategoryCode),
            getPaymentAccessSummary(),
        ]);

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Nauka teorii"
                description="Ćwicz pytania teoretyczne"
            >
                <TheoryLicenseCategorySelect
                    licenseCategories={licenseCategories}
                    selectedLicenseCategoryCode={selectedLicenseCategoryCode}
                />
            </DashboardHeader>

            <ProgressCard
                totalDone={summary.answeredQuestions}
                totalQuestions={summary.totalQuestions}
                accuracy={summary.accuracy}
            />

            <TheoryAccessCard access={paymentAccess.theory} />

            <TheoryQuickModesSection
                mistakesCount={summary.mistakesCount}
                licenseCategoryCode={selectedLicenseCategoryCode}
                access={paymentAccess.theory}
                inProgressExam={summary.inProgressExam}
            />

            <TheoryExamAttemptsSection
                attempts={examAttempts}
                licenseCategoryCode={selectedLicenseCategoryCode}
                canCreateExamSession={paymentAccess.theory.canCreateExamSession}
                inProgressExam={summary.inProgressExam}
            />

            <TheoryCategoriesSection
                modules={categories}
                licenseCategoryCode={selectedLicenseCategoryCode}
                hasTheoryAccess={paymentAccess.theory.hasTheoryAccess}
                freeExamAttemptsPerDay={
                    paymentAccess.theory.freeExamAttemptsPerDay
                }
            />

            <QuestionSourceNote />
        </div>
    );
};

export default TheoryPage;
