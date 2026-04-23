import type { Metadata } from 'next';

import { ClipboardList } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { NextLessonBanner } from './components/NextLessonBanner';

export const metadata: Metadata = {
    title: 'Moje kursy',
    description: 'Zobacz listę swoich kursów w aplikacji Drively.',
};

export default function MyCoursesPage() {
    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={ClipboardList}
                title="Moje kursy"
                description="Zarządzaj swoimi jazdami i śledź postępy"
            />

            <NextLessonBanner
                topic="Jazda po mieście i parkowanie"
                startDatetime={new Date('2026-04-25T14:00:00')}
                endDatetime={new Date('2026-04-25T15:30:00')}
                instructorFullName="Jan Kowalski"
            />
        </div>
    );
}
