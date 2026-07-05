import type { Metadata } from 'next';

import { History } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { DashboardHeader } from '@/components/DashboardHeader';

import { getTheoryDashboardPath } from '@/lib/routes';

import { TheoryExamAttemptsSection } from '../components/TheoryExamAttemptsSection';
import { getExamAttempts } from '../lib/exam-attempts';
import {
    getTheoryLicenseCategories,
    resolveTheoryLicenseCategoryCodeFromSearchParams,
} from '../lib/license-categories';

export async function generateMetadata(): Promise<Metadata> {
    const t = await getTranslations('theory.history');
    return {
        title: t('metaTitle'),
        description: t('metaDescription'),
    };
}

interface TheoryExamHistoryPageProps {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function TheoryExamHistoryPage({
    searchParams,
}: TheoryExamHistoryPageProps) {
    const t = await getTranslations('theory.history');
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
                title={t('headerTitle')}
                description={t('headerDescription')}
                backLinkHref={getTheoryDashboardPath(
                    selectedLicenseCategoryCode,
                )}
                backLinkText={t('backLink')}
            />

            <TheoryExamAttemptsSection
                attempts={attempts}
                licenseCategoryCode={selectedLicenseCategoryCode}
                limit={attempts.length || 3}
                showFullHistoryLink={false}
            />
        </div>
    );
}
