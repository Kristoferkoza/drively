import type { Metadata } from 'next';

import { BookOpen } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { DashboardHeader } from '@/components/DashboardHeader';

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

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations('theory.dashboard');
    return {
        title: t('metaTitle'),
        description: t('metaDescription'),
    };
}

interface TheoryPageProps {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function TheoryPage({ searchParams }: TheoryPageProps) {
    const t = await getTranslations('theory.dashboard');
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
                icon={BookOpen}
                title={t('headerTitle')}
                description={t('headerDescription')}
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
            />

            <TheoryExamAttemptsSection
                attempts={examAttempts}
                licenseCategoryCode={selectedLicenseCategoryCode}
            />

            <TheoryCategoriesSection
                modules={categories}
                licenseCategoryCode={selectedLicenseCategoryCode}
                hasTheoryAccess={paymentAccess.theory.hasTheoryAccess}
            />
        </div>
    );
}
