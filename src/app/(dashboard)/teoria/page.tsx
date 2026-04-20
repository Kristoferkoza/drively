import { DashboardHeader } from '@/components/DashboardHeader';
import { SectionHeader } from '@/components/SectionHeader';
import { BookOpen } from 'lucide-react';
import type { Metadata } from 'next';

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

            <div className="space-y-3">
                <SectionHeader label="Kategorie pytań" />

                {/* <TheoryCategories /> */}
            </div>
        </div>
    );
}
