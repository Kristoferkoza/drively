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
                lesson={{
                    topic: 'Parkowanie równoległe i manewry na placu',
                    startTime: '16:30',
                    endTime: '18:00',
                }}
                instructor={{
                    firstName: 'Marek',
                    lastName: 'Kowalski',
                }}
                capitalizedDate="Poniedziałek, 29 kwietnia"
            />
        </div>
    );
}
