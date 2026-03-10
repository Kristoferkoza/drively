import { Calendar } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { LessonsTabs } from './LessonsTabs';

export default async function SchoolSettingsLayout({
    children,
    params,
}: {
    children: React.ReactNode;
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;
    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Twoje lekcje"
                description="Przeglądaj nadchodzące i przeszłe jazdy"
                icon={Calendar}
                backLinkHref={`/szkoly/${uuid}`}
                backLinkText="Wróć do strony głównej"
            />

            <LessonsTabs uuid={uuid}>{children}</LessonsTabs>
        </div>
    );
}
