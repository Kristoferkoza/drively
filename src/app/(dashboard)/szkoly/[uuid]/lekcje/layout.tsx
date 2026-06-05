import { Calendar } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { schoolRoutes } from '@/lib/routes';

import { getSchoolAccessOrNotFound } from '../lib/access';
import { LessonsTabs } from './LessonsTabs';

export default async function LessonsLayout({
    children,
    params,
}: {
    children: React.ReactNode;
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;
    await getSchoolAccessOrNotFound(uuid, { requireGroupsAny: ['lessonView'] });

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Twoje lekcje"
                description="Przeglądaj nadchodzące i przeszłe jazdy"
                icon={Calendar}
                backLinkHref={schoolRoutes.dashboard.format({
                    schoolUuid: uuid,
                })}
                backLinkText="Wróć do strony głównej"
            />

            <LessonsTabs uuid={uuid}>{children}</LessonsTabs>
        </div>
    );
}
