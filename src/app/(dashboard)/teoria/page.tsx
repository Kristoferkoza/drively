import type { Metadata } from 'next';

import { BookOpen } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { SectionHeader } from '@/components/SectionHeader';

import { ProgressCard } from './components/ProgressCard';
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

            <ProgressCard
                totalDone={1240}
                totalQuestions={2500}
                accuracy={78}
                overallProgress={50}
            />

            <TheoryQuickModesSection mistakesCount={12} />

            <div className="space-y-3">
                <SectionHeader label="Kategorie pytań" />
                {/* <TheoryCategories /> */}
            </div>
        </div>
    );
}
