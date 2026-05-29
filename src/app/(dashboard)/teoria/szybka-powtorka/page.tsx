import type { Metadata } from 'next';

import { Zap } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { getTheoryCategories } from '../lib/categories';
import { TheoryLicenseCategorySelect } from '../components/TheoryLicenseCategorySelect';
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

export default async function QuickReviewPage({ searchParams }: QuickReviewPageProps) {
    const resolvedSearchParams = await searchParams;
    const licenseCategories = await getTheoryLicenseCategories();
    const selectedLicenseCategoryCode =
        resolveTheoryLicenseCategoryCodeFromSearchParams(
            resolvedSearchParams,
            licenseCategories,
        );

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
                icon={Zap}
                title="Szybka powtórka"
                description="Krótki quiz z aktywnych błędów, nowych pytań i losowych pytań z banku."
                backLinkHref={`/teoria?licenseCategory=${selectedLicenseCategoryCode}`}
                backLinkText="Wróć do teorii"
                iconColor="purple"
            />

            <TheoryLicenseCategorySelect
                licenseCategories={licenseCategories}
                selectedLicenseCategoryCode={selectedLicenseCategoryCode}
            />

            <QuickReviewQuizClient
                key={selectedLicenseCategoryCode}
                initialQuestions={questions}
                categoryLabels={categoryLabels}
                licenseCategoryCode={selectedLicenseCategoryCode}
            />
        </div>
    );
}
