import { DashboardHeader } from '@/components/DashboardHeader';

import { schoolRoutes } from '@/lib/routes';
import { toSchoolPolicy } from '@/lib/work-permissions';

import { getSchoolAccessOrForbidden, isSchoolAreaDenied } from '../lib/access';
import { getSchoolLessonSchedulingOptions } from '../lib/api';
import { SchoolAreaForbidden } from '../shared/components/SchoolAreaForbidden';
import { SchoolLessonsTabs } from '../shared/components/SchoolAreaTabs';
import { LessonBackdatedScheduleDialog } from './nadchodzace/components/LessonBackdatedScheduleDialog';
import { LessonScheduleDialog } from './nadchodzace/components/LessonScheduleDialog';

const LessonsLayout = async ({
    children,
    params,
}: {
    children: React.ReactNode;
    params: Promise<{ slug: string }>;
}) => {
    const { slug } = await params;
    const access = await getSchoolAccessOrForbidden(slug, {
        requireCapabilitiesAny: ['lessons:view'],
    });

    // Answered before the scheduling options are fetched: this gate covers the
    // whole subtree, and a role it turns away has no business asking the API who
    // could be scheduled. The denial stands alone rather than inside the module
    // tabs, because every one of those tabs comes back through this same gate.
    if (isSchoolAreaDenied(access)) {
        return (
            <SchoolAreaForbidden
                schoolSlug={slug}
                denied={access.requirement}
            />
        );
    }
    const { schoolDetails } = access;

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
                backLinkHref={schoolRoutes.dashboard.format({
                    schoolSlug: slug,
                })}
                backLinkText="Wróć do centrum szkoły"
            >
                {canScheduleLessons && schedulingOptions && (
                    <>
                        <LessonBackdatedScheduleDialog
                            schoolSlug={slug}
                            options={schedulingOptions}
                        />
                        <LessonScheduleDialog
                            schoolSlug={slug}
                            options={schedulingOptions}
                        />
                    </>
                )}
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
