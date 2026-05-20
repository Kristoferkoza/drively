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
import { SectionHeader } from '@/components/SectionHeader';

import {
    findTheoryCategoryByRouteParam,
    getTheoryCategories,
} from '../../lib/categories';
import { getTheoryCategoryQuestions } from '../../lib/category-questions';
import { CategoryQuizClient } from './CategoryQuizClient';

interface TheoryCategoryPageProps {
    params: Promise<{ categoryId: string }>;
}

export const metadata: Metadata = {
    title: 'Nauka z kategorii',
    description: 'Ćwicz pytania teoretyczne z wybranej kategorii w formie quizu',
};

export default async function TheoryCategoryPage({
    params,
}: TheoryCategoryPageProps) {
    const { categoryId: categoryRouteParam } = await params;

    const categories = await getTheoryCategories();
    const category = findTheoryCategoryByRouteParam(
        categories,
        categoryRouteParam,
    );
    if (!category) notFound();

    const questionsResult = await getTheoryCategoryQuestions(category.id);
    const questions = questionsResult.questions;

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={category.icon}
                iconColor={category.iconColor}
                title={category.name}
                description={category.description}
                backLinkHref="/teoria"
                backLinkText="Wróć do teorii"
            />

            <Card>
                <CardHeader>
                    <CardTitle>Tematy w kategorii</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="flex flex-wrap gap-2">
                        {category.topics.map((topic) => (
                            <Badge key={topic} variant="default">
                                {topic}
                            </Badge>
                        ))}
                    </div>
                </CardContent>
            </Card>

            <div className="space-y-3">
                <div className="flex items-baseline justify-between gap-3">
                    <SectionHeader label="Quiz z kategorii" />
                    <p className="text-muted-foreground text-sm">
                        {questions.length} pytań do zaliczenia
                    </p>
                </div>

                <CategoryQuizClient
                    categoryId={category.id}
                    categoryName={category.name}
                    initialQuestions={questions}
                    loadErrorMessage={questionsResult.errorMessage}
                />
            </div>
        </div>
    );
}
