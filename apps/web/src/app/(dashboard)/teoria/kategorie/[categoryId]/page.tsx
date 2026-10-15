import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import { DashboardHeader } from '@/components/DashboardHeader';

import { getTheoryDashboardPath } from '@/lib/routes';

import {
    findTheoryCategoryByRouteParam,
    getTheoryCategories,
    getTheoryCategoryHref,
} from '../../lib/categories';
import { getTheoryCategoryQuestions } from '../../lib/category-questions';
import { getTheoryHrefWithLicenseCategory } from '../../lib/license-category-url';
import { resolveTheoryQuizAccess } from '../../lib/theory-quiz-access';
import { findNextTheoryCategory } from '../../lib/utils';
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
    const access = await resolveTheoryQuizAccess(resolvedSearchParams, {
        title: 'Nauka z kategorii',
        description:
            'Ćwicz pytania teoretyczne z wybranej kategorii w formie quizu',
    });
    if (!access.allowed) return access.paywall;
    const selectedLicenseCategoryCode = access.licenseCategoryCode;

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
    const nextCategory = findNextTheoryCategory(categories, category.id);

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

            <CategoryQuizClient
                key={selectedLicenseCategoryCode}
                categoryId={category.id}
                initialQuestions={questions}
                loadErrorMessage={questionsResult.errorMessage}
                licenseCategoryCode={selectedLicenseCategoryCode}
                nextCategory={
                    nextCategory && {
                        name: nextCategory.name,
                        href: getTheoryHrefWithLicenseCategory(
                            getTheoryCategoryHref(nextCategory),
                            selectedLicenseCategoryCode,
                        ),
                    }
                }
            />
        </div>
    );
};

export default TheoryCategoryPage;
