import Link from 'next/link';

import { UserPlus } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { Button } from '@/components/ui/button';

import { schoolRoutes } from '@/lib/routes';
import { toSchoolPolicy } from '@/lib/work-permissions';

import { getSchoolAccessOrForbidden, isSchoolAreaDenied } from '../lib/access';
import {
    getSchoolLessonSchedulingOptions,
    getSchoolLessons,
} from '../lib/api/school';
import { SchoolAreaForbidden } from '../shared/components/SchoolAreaForbidden';
import { SchoolAreaTabs } from '../shared/components/SchoolAreaTabs';
import {
    canAccessLessonSettlements,
    canAccessOutstandingDocs,
} from '../shared/lib/school-area-navigation';
import { fetchOutstandingDocumentation } from './lib/api';
import { LessonBackdatedScheduleDialog } from './nadchodzace/components/LessonBackdatedScheduleDialog';
import { LessonScheduleDialog } from './nadchodzace/components/LessonScheduleDialog';
import { hasInstructorForAnyStudent } from './nadchodzace/components/lesson-schedule-options';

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

    // Answered before the scheduling options are fetched: a role this gate turns
    // away has no business asking the API who could be scheduled. The denial
    // stands alone, because every tab comes back through this same gate.
    if (isSchoolAreaDenied(access)) {
        return (
            <SchoolAreaForbidden
                schoolSlug={slug}
                denied={access.requirement}
            />
        );
    }
    const policy = toSchoolPolicy(access.schoolDetails);

    // Each backlog tab carries the count of the list it opens, asked the same way.
    const [schedulingOptions, settlements, outstandingDocs] = await Promise.all(
        [
            getSchoolLessonSchedulingOptions(slug),
            canAccessLessonSettlements(policy)
                ? getSchoolLessons(slug, {
                      scope: 'settlement',
                      limit: 1,
                      offset: 0,
                  })
                : null,
            canAccessOutstandingDocs(policy)
                ? fetchOutstandingDocumentation(slug, { limit: 1 })
                : null,
        ],
    );
    const hasTeacher = schedulingOptions
        ? hasInstructorForAnyStudent(schedulingOptions)
        : false;
    const canScheduleLessons = Boolean(
        schedulingOptions &&
        hasTeacher &&
        schedulingOptions.vehicles.length > 0,
    );
    // Learners wait while nobody teaches their category: the header says where
    // an instructor is added instead of offering a dialog that cannot finish.
    const needsInstructor = Boolean(
        schedulingOptions?.students.length && !hasTeacher,
    );

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Jazdy"
                description="Plan jazd, kalendarz instruktorów, jazdy do potwierdzenia i historia zajęć"
                backLinkHref={schoolRoutes.dashboard.format({
                    schoolSlug: slug,
                })}
                backLinkText="Wróć do centrum szkoły"
            >
                {needsInstructor && access.canManageStaff && (
                    <Button asChild variant="outline" icon={UserPlus}>
                        <Link
                            href={schoolRoutes.staff.format({
                                schoolSlug: slug,
                            })}
                        >
                            Dodaj instruktora
                        </Link>
                    </Button>
                )}
                {canScheduleLessons && schedulingOptions && (
                    <>
                        <LessonBackdatedScheduleDialog
                            schoolSlug={slug}
                            options={schedulingOptions}
                        />
                        <LessonScheduleDialog
                            schoolSlug={slug}
                            options={schedulingOptions}
                            canInviteStudents={access.canManageStudents}
                        />
                    </>
                )}
            </DashboardHeader>

            <SchoolAreaTabs
                area="lessons"
                schoolSlug={slug}
                policy={policy}
                badges={{
                    rozliczenia: settlements?.totalCount,
                    'do-uzupelnienia': outstandingDocs?.count,
                }}
            >
                {children}
            </SchoolAreaTabs>
        </div>
    );
};

export default LessonsLayout;
