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
    params: Promise<{ slug: string }>;
}) => {
    const { slug } = await params;
    const { schoolDetails } = await getSchoolAccessOrNotFound(slug, {
        requireCapabilitiesAny: ['lessons:view'],
    });

    const schedulingOptions = await getSchoolLessonSchedulingOptions(slug);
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
                    schoolSlug: slug,
                })}
                backLinkText="Wróć do centrum szkoły"
            >
                {canScheduleLessons && schedulingOptions ? (
                    <LessonScheduleDialog
                        schoolSlug={slug}
                        options={schedulingOptions}
                    />
                ) : null}
            </DashboardHeader>

            <SchoolLessonsTabs
                schoolSlug={slug}
                policy={toSchoolPolicy(schoolDetails)}
            >
                {children}
            </SchoolLessonsTabs>
        </div>
    );
};

export default LessonsLayout;
