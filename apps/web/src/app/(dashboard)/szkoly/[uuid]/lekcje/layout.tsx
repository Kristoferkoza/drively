import { Calendar } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { schoolRoutes } from '@/lib/routes';
import { toSchoolPolicy } from '@/lib/work-permissions';

import { SchoolLessonsTabs } from '../_shared/components/SchoolAreaTabs';
import { getSchoolAccessOrNotFound } from '../lib/access';
import { getSchoolLessonSchedulingOptions } from '../lib/api';
import { LessonScheduleDialog } from './nadchodzace/components/LessonScheduleDialog';

const LessonsLayout = async ({
    children,
    params,
}: {
    children: React.ReactNode;
    params: Promise<{ uuid: string }>;
}) => {
    const { uuid } = await params;
    const { schoolDetails } = await getSchoolAccessOrNotFound(uuid, {
        requireCapabilitiesAny: ['lessons:view'],
    });

    const schedulingOptions = await getSchoolLessonSchedulingOptions(uuid);
    const canScheduleLessons = schedulingOptions
        ? schedulingOptions.students.length > 0 &&
          schedulingOptions.instructors.length > 0 &&
          schedulingOptions.vehicles.length > 0
        : false;

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Lekcje"
                description="Plan jazd, kalendarz instruktorów, rozliczenia i historia zajęć"
                icon={Calendar}
                backLinkHref={schoolRoutes.dashboard.format({
                    schoolUuid: uuid,
                })}
                backLinkText="Wróć do centrum szkoły"
            >
                {canScheduleLessons && schedulingOptions ? (
                    <LessonScheduleDialog
                        schoolUuid={uuid}
                        options={schedulingOptions}
                    />
                ) : null}
            </DashboardHeader>

            <SchoolLessonsTabs
                schoolUuid={schoolDetails.uuid}
                policy={toSchoolPolicy(schoolDetails)}
            >
                {children}
            </SchoolLessonsTabs>
        </div>
    );
};

export default LessonsLayout;
