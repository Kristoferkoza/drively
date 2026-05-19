import type { Metadata } from 'next';

import { BookOpen } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { ProgressCard } from './components/ProgressCard';
import { TheoryCategoriesSection } from './components/TheoryCategoriesSection';
import { TheoryExamAttemptsSection } from './components/TheoryExamAttemptsSection';
import { TheoryQuickModesSection } from './components/TheoryQuickModesSection';
import { getTheoryCategories } from './lib/categories';
import { getExamAttempts } from './lib/exam-attempts';
import { getTheorySummary } from './lib/theory-summary';

export const metadata: Metadata = {
    title: 'Teoria',
    description: 'Ćwicz pytania teoretyczne i zdaj egzamin bez problemów',
};

export default async function TheoryPage() {
    const [summary, examAttempts, categories] = await Promise.all([
        getTheorySummary(),
        getExamAttempts(),
        getTheoryCategories(),
    ]);

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={BookOpen}
                title="Nauka teorii"
                description="Ćwicz pytania teoretyczne"
            />

            <ProgressCard
                totalDone={summary.answeredQuestions}
                totalQuestions={summary.totalQuestions}
                accuracy={summary.accuracy}
            />

            <TheoryQuickModesSection mistakesCount={summary.mistakesCount} />

            <TheoryExamAttemptsSection attempts={examAttempts} />

            <TheoryCategoriesSection modules={categories} />
        </div>
    );
}
