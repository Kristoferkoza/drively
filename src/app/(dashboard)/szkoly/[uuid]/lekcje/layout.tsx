import { Calendar } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { schoolRoutes } from '@/lib/routes';

import { getSchoolAccessOrNotFound } from '../lib/access';
import { getSchoolLessonSchedulingOptions } from '../lib/api';
import { LessonsTabs } from './LessonsTabs';
import { LessonScheduleDialog } from './nadchodzace/components/LessonScheduleDialog';

export default async function LessonsLayout({
    children,
    params,
}: {
    children: React.ReactNode;
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;
    await getSchoolAccessOrNotFound(uuid, { requireGroupsAny: ['lessonView'] });

    const schedulingOptions = await getSchoolLessonSchedulingOptions(uuid);
    const canScheduleLessons = schedulingOptions
        ? schedulingOptions.students.length > 0 &&
          schedulingOptions.instructors.length > 0 &&
          schedulingOptions.vehicles.length > 0
        : false;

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
            >
                {canScheduleLessons && schedulingOptions ? (
                    <LessonScheduleDialog
                        schoolUuid={uuid}
                        options={schedulingOptions}
                    />
                ) : null}
            </DashboardHeader>

            <LessonsTabs uuid={uuid}>{children}</LessonsTabs>
        </div>
    );
}
