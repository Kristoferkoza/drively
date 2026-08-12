import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { DashboardHeader } from '@/components/DashboardHeader';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { getPaymentAccessSummary } from '@/lib/payments';
import { getTheoryDashboardPath } from '@/lib/routes';

import { TheoryAccessCard } from '../../components/payments/TheoryAccessCard';
import {
    findTheoryCategoryByRouteParam,
    getTheoryCategories,
} from '../../lib/categories';
import { getTheoryCategoryQuestions } from '../../lib/category-questions';
import {
    getTheoryLicenseCategories,
    resolveTheoryLicenseCategoryCodeFromSearchParams,
} from '../../lib/license-categories';
import { CategoryQuizClient } from './CategoryQuizClient';

interface TheoryCategoryPageProps {
    params: Promise<{ categoryId: string }>;
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export const metadata: Metadata = {
    title: 'Nauka z kategorii',
    description:
        'Ćwicz pytania teoretyczne z wybranej kategorii w formie quizu',
};

const TheoryCategoryPage = async ({
    params,
    searchParams,
}: TheoryCategoryPageProps) => {
    const [{ categoryId: categoryRouteParam }, resolvedSearchParams] =
        await Promise.all([params, searchParams]);
    const [licenseCategories, paymentAccess] = await Promise.all([
        getTheoryLicenseCategories(),
        getPaymentAccessSummary(),
    ]);
    const selectedLicenseCategoryCode =
        resolveTheoryLicenseCategoryCodeFromSearchParams(
            resolvedSearchParams,
            licenseCategories,
        );

    // Paid mode: category quizzes require a theory subscription. Without it the
    // backend answers 403, which the fetch flattens into an empty quiz. Show the
    // paywall instead (mirrors mobile PracticeScreen).
    if (!paymentAccess.theory.hasTheoryAccess) {
        return (
            <div className="space-y-6">
                <DashboardHeader
                    title="Nauka z kategorii"
                    description="Ćwicz pytania teoretyczne z wybranej kategorii w formie quizu"
                    backLinkHref={getTheoryDashboardPath(
                        selectedLicenseCategoryCode,
                    )}
                    backLinkText="Wróć do teorii"
                />
                <TheoryAccessCard access={paymentAccess.theory} />
            </div>
        );
    }

    const categories = await getTheoryCategories(selectedLicenseCategoryCode);
    const category = findTheoryCategoryByRouteParam(
        categories,
        categoryRouteParam,
    );
    if (!category) notFound();

    const questionsResult = await getTheoryCategoryQuestions(
        category.id,
        selectedLicenseCategoryCode,
    );
    const questions = questionsResult.questions;

    return (
        <div className="space-y-6">
            <DashboardHeader
                title={category.name}
                description={category.description}
                backLinkHref={getTheoryDashboardPath(
                    selectedLicenseCategoryCode,
                )}
                backLinkText="Wróć do teorii"
            />

            <Card>
                <CardHeader>
                    <CardTitle>Tematy w kategorii</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-wrap gap-2">
                        {category.topics.map((topic) => (
                            <Badge key={topic}>{topic}</Badge>
                        ))}
                    </div>
                </CardContent>
            </Card>

            <CategoryQuizClient
                key={selectedLicenseCategoryCode}
                categoryId={category.id}
                categoryName={category.name}
                initialQuestions={questions}
                loadErrorMessage={questionsResult.errorMessage}
                licenseCategoryCode={selectedLicenseCategoryCode}
            />
        </div>
    );
};

export default TheoryCategoryPage;
