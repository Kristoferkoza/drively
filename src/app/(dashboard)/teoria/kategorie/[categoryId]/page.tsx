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

import { getTheoryCategories } from '../../lib/categories';
import { getTheoryCategoryQuestions } from '../../lib/category-questions';

interface TheoryCategoryPageProps {
    params: Promise<{ categoryId: string }>;
}

export const metadata: Metadata = {
    title: 'Kategoria pytań',
    description: 'Przeglądaj pytania teoretyczne z wybranej kategorii',
};

const getScopeLabel = (scope: 'basic' | 'specialist') =>
    scope === 'basic' ? 'Podstawowe' : 'Specjalistyczne';

export default async function TheoryCategoryPage({
    params,
}: TheoryCategoryPageProps) {
    const { categoryId } = await params;

    const categories = await getTheoryCategories();
    const category = categories.find((item) => item.id === categoryId);
    if (!category) notFound();

    const questions = await getTheoryCategoryQuestions(category.id);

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
                    <h2 className="text-lg font-bold">Pytania</h2>
                    <p className="text-muted-foreground text-sm">
                        {questions.length} pytań
                    </p>
                </div>

                {questions.length > 0 ? (
                    <div className="space-y-3">
                        {questions.map((question) => (
                            <Card key={question.sourceQuestionId}>
                                <CardContent className="space-y-4 pt-6">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <Badge variant="pending">
                                            {getScopeLabel(question.scope)}
                                        </Badge>
                                        <Badge variant="default">
                                            {question.points} pkt
                                        </Badge>
                                        {question.topic && (
                                            <Badge variant="default">
                                                {question.topic}
                                            </Badge>
                                        )}
                                    </div>

                                    <p className="font-medium">
                                        {question.text}
                                    </p>

                                    <div className="space-y-2">
                                        {question.options.map((option) => (
                                            <div
                                                key={option.key}
                                                className="border-border bg-muted/30 flex gap-3 rounded-lg border px-3 py-2 text-sm"
                                            >
                                                <span className="font-bold">
                                                    {option.key}
                                                </span>
                                                <span>{option.label}</span>
                                            </div>
                                        ))}
                                    </div>
                                </CardContent>
                            </Card>
                        ))}
                    </div>
                ) : (
                    <Card>
                        <CardContent className="pt-6">
                            <p className="text-muted-foreground text-sm">
                                Ta kategoria nie ma jeszcze aktywnych pytań.
                            </p>
                        </CardContent>
                    </Card>
                )}
            </div>
        </div>
    );
}
