import type { Metadata } from 'next';

import { DashboardHeader } from '@/components/DashboardHeader';

import { getPaymentAccessSummary } from '@/lib/payments';
import { getTheoryDashboardPath } from '@/lib/routes';

import { TheoryAccessCard } from '../components/payments/TheoryAccessCard';
import { getTheoryCategories } from '../lib/categories';
import {
    getTheoryLicenseCategories,
    resolveTheoryLicenseCategoryCodeFromSearchParams,
} from '../lib/license-categories';
import { getQuickReviewQuestions } from '../lib/quick-review';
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
    const [licenseCategories, paymentAccess] = await Promise.all([
        getTheoryLicenseCategories(),
        getPaymentAccessSummary(),
    ]);
    const selectedLicenseCategoryCode =
        resolveTheoryLicenseCategoryCodeFromSearchParams(
            resolvedSearchParams,
            licenseCategories,
        );

    // Paid mode: without theory access the backend answers 403, which the fetch
    // would flatten into an empty quiz ("brak pytań"). Show the paywall instead
    // of pretending there simply are no questions (mirrors mobile PracticeScreen).
    if (!paymentAccess.theory.hasTheoryAccess) {
        return (
            <div className="space-y-6">
                <DashboardHeader
                    title="Szybka powtórka"
                    description="Krótki quiz z najważniejszych pytań teoretycznych."
                    backLinkHref={getTheoryDashboardPath(
                        selectedLicenseCategoryCode,
                    )}
                    backLinkText="Wróć do teorii"
                />
                <TheoryAccessCard access={paymentAccess.theory} />
            </div>
        );
    }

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
