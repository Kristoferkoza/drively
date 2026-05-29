import { notFound } from 'next/navigation';

import type { Metadata } from 'next';

import { Badge } from '@/components/ui/badge';
import {
    Card,
    CardContent,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { DashboardHeader } from '@/components/DashboardHeader';

import { TheoryLicenseCategorySelect } from '../../components/TheoryLicenseCategorySelect';
import {
    getTheoryLicenseCategories,
    resolveTheoryLicenseCategoryCodeFromSearchParams,
} from '../../lib/license-categories';

import {
    findTheoryCategoryByRouteParam,
    getTheoryCategories,
} from '../../lib/categories';
import { getTheoryCategoryQuestions } from '../../lib/category-questions';
import { CategoryQuizClient } from './CategoryQuizClient';

interface TheoryCategoryPageProps {
    params: Promise<{ categoryId: string }>;
    searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export const metadata: Metadata = {
    title: 'Nauka z kategorii',
    description: 'Ćwicz pytania teoretyczne z wybranej kategorii w formie quizu',
};

export default async function TheoryCategoryPage({
    params,
    searchParams,
}: TheoryCategoryPageProps) {
    const [{ categoryId: categoryRouteParam }, resolvedSearchParams] =
        await Promise.all([params, searchParams]);
    const licenseCategories = await getTheoryLicenseCategories();
    const selectedLicenseCategoryCode =
        resolveTheoryLicenseCategoryCodeFromSearchParams(
            resolvedSearchParams,
            licenseCategories,
        );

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
                icon={category.icon}
                iconColor={category.iconColor}
                title={category.name}
                description={category.description}
                backLinkHref={`/teoria?licenseCategory=${selectedLicenseCategoryCode}`}
                backLinkText="Wróć do teorii"
            />

            <TheoryLicenseCategorySelect
                licenseCategories={licenseCategories}
                selectedLicenseCategoryCode={selectedLicenseCategoryCode}
            />

            <Card>
                <CardHeader>
                    <CardTitle>Tematy w kategorii</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-wrap gap-2">
                        {category.topics.map((topic) => (
                            <Badge key={topic}>
                                {topic}
                            </Badge>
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
}
