import type { Metadata } from 'next';

import { ClipboardList } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { ExamClient } from './components/ExamClient';

export const metadata: Metadata = {
    title: 'Egzamin próbny',
    description: 'Rozwiąż pełny egzamin próbny w warunkach zbliżonych do WORD',
};

export default function ExamSessionPage() {
    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={ClipboardList}
                title="Egzamin próbny"
                description="32 pytania · 25 minut · warunki zbliżone do egzaminu"
                backLinkHref="/teoria"
                backLinkText="Wróć do teorii"
            />

            <ExamClient />
        </div>
    );
}
