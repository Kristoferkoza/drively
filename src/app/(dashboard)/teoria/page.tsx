import type { Metadata } from 'next';

import { BookOpen } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { ProgressCard } from './components/ProgressCard';
import { TheoryCategoriesSection } from './components/TheoryCategoriesSection';
import { TheoryQuickModesSection } from './components/TheoryQuickModesSection';

export const metadata: Metadata = {
    title: 'Teoria',
    description: 'Ćwicz pytania teoretyczne i zdaj egzamin bez problemów',
};

export default function TheoryPage() {
    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={BookOpen}
                title="Nauka teorii"
                description="Ćwicz pytania teoretyczne"
            />

            <ProgressCard totalDone={983} totalQuestions={2500} accuracy={78} />

            <TheoryQuickModesSection mistakesCount={12} />

            <TheoryCategoriesSection />
        </div>
    );
}
