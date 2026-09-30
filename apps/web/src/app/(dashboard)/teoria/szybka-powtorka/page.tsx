import type { Metadata } from 'next';

import { DashboardHeader } from '@/components/DashboardHeader';

import { getTheoryDashboardPath } from '@/lib/routes';

import { getTheoryCategories } from '../lib/categories';
import { getQuickReviewQuestions } from '../lib/quick-review';
import { resolveTheoryQuizAccess } from '../lib/theory-quiz-access';
import { QuickReviewQuizClient } from './QuickReviewQuizClient';

export const metadata: Metadata = {
    title: 'Szybka powtórka',
    description: 'Krótki quiz z najważniejszych pytań teoretycznych',
};

interface QuickReviewPageProps {
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}

const QuickReviewPage = async ({ searchParams }: QuickReviewPageProps) => {
    const resolvedSearchParams = await searchParams;
    const access = await resolveTheoryQuizAccess(resolvedSearchParams, {
        title: 'Szybka powtórka',
        description: 'Krótki quiz z najważniejszych pytań teoretycznych.',
    });
    if (!access.allowed) return access.paywall;
    const selectedLicenseCategoryCode = access.licenseCategoryCode;

    const [questions, categories] = await Promise.all([
        getQuickReviewQuestions(selectedLicenseCategoryCode),
        getTheoryCategories(selectedLicenseCategoryCode),
    ]);

    const categoryLabels = Object.fromEntries(
        categories.map((category) => [category.id, category.name]),
    );

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Szybka powtórka"
                description="Krótki quiz z aktywnych błędów, nowych pytań i losowych pytań z banku."
                backLinkHref={getTheoryDashboardPath(
                    selectedLicenseCategoryCode,
                )}
                backLinkText="Wróć do teorii"
            />

            <QuickReviewQuizClient
                key={selectedLicenseCategoryCode}
                initialQuestions={questions}
                categoryLabels={categoryLabels}
                licenseCategoryCode={selectedLicenseCategoryCode}
            />
        </div>
    );
};

export default QuickReviewPage;
