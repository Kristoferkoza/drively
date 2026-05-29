import type { Metadata } from 'next';

import { Zap } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { getTheoryCategories } from '../lib/categories';
import { getQuickReviewQuestions } from '../lib/quick-review';
import { QuickReviewQuizClient } from './QuickReviewQuizClient';

export const metadata: Metadata = {
    title: 'Szybka powtórka',
    description: 'Krótki quiz z najważniejszych pytań teoretycznych',
};

export default async function QuickReviewPage() {
    const [questions, categories] = await Promise.all([
        getQuickReviewQuestions(),
        getTheoryCategories(),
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
                backLinkHref="/teoria"
                backLinkText="Wróć do teorii"
                iconColor="purple"
            />

            <QuickReviewQuizClient
                initialQuestions={questions}
                categoryLabels={categoryLabels}
            />
        </div>
    );
}
