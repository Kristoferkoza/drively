import type { Metadata } from 'next';

import { BookOpen } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { ProgressCard } from './components/ProgressCard';
import { TheoryCategoriesSection } from './components/TheoryCategoriesSection';
import { TheoryExamAttemptsSection } from './components/TheoryExamAttemptsSection';
import { TheoryQuickModesSection } from './components/TheoryQuickModesSection';
import { TheoryLicenseCategorySelect } from './components/TheoryLicenseCategorySelect';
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

export default async function TheoryPage({ searchParams }: TheoryPageProps) {
    const resolvedSearchParams = await searchParams;
    const licenseCategories = await getTheoryLicenseCategories();
    const selectedLicenseCategoryCode =
        resolveTheoryLicenseCategoryCodeFromSearchParams(
            resolvedSearchParams,
            licenseCategories,
        );

    const [summary, examAttempts, categories] = await Promise.all([
        getTheorySummary(selectedLicenseCategoryCode),
        getExamAttempts(selectedLicenseCategoryCode),
        getTheoryCategories(selectedLicenseCategoryCode),
    ]);

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={BookOpen}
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

            <TheoryQuickModesSection
                mistakesCount={summary.mistakesCount}
                licenseCategoryCode={selectedLicenseCategoryCode}
            />

            <TheoryExamAttemptsSection
                attempts={examAttempts}
                licenseCategoryCode={selectedLicenseCategoryCode}
            />

            <TheoryCategoriesSection
                modules={categories}
                licenseCategoryCode={selectedLicenseCategoryCode}
            />
        </div>
    );
}
