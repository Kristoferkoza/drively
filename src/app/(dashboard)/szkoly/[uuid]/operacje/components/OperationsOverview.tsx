import {
    canAccessFirstLessonPlanning,
    canAccessLessonSettlements,
    canAccessOperationTab,
} from '../../_shared/lib/schoolAreaNavigation';
import type { SchoolDashboardData } from '../../lib/dashboard-schemas';
import type { SchoolDetails } from '../../lib/schemas';
import { FirstLessonPlanningCard } from './FirstLessonPlanningCard';
import { MyPendingLessonsCard } from './MyPendingLessonsCard';
import { PendingInstructorProposalsCard } from './PendingInstructorProposalsCard';
import { WaitingInstructorDashboardCard } from './WaitingInstructorDashboardCard';

export const OperationsOverview = ({
    schoolDetails,
    dashboard,
}: {
    schoolDetails: SchoolDetails;
    dashboard: SchoolDashboardData;
}) => {
    const permissions = schoolDetails.permissions;
    const schoolUuid = schoolDetails.uuid;
    const showQueue = canAccessOperationTab(permissions, 'queue');
    const showFirstLesson = canAccessFirstLessonPlanning(permissions);
    const showProposals = canAccessOperationTab(permissions, 'proposals');
    const showLessonSettlements = canAccessLessonSettlements(permissions);

    return (
        <div className="space-y-5">
            <div className="space-y-1">
                <h2 className="text-xl font-bold">Do zrobienia</h2>
                <p className="text-muted-foreground text-sm">
                    Najważniejsze sprawy operacyjne zebrane w jednym miejscu.
                    Szczegóły znajdziesz w zakładkach powyżej.
                </p>
            </div>

            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                {showQueue && (
                    <WaitingInstructorDashboardCard
                        schoolUuid={schoolUuid}
                        students={dashboard.studentsWaitingForInstructor}
                    />
                )}

                {showFirstLesson && (
                    <FirstLessonPlanningCard
                        schoolUuid={schoolUuid}
                        students={dashboard.studentsWithoutFirstLesson}
                    />
                )}

                {showProposals && (
                    <PendingInstructorProposalsCard
                        schoolUuid={schoolUuid}
                        proposals={dashboard.pendingInstructorProposals}
                    />
                )}

                {showLessonSettlements && (
                    <MyPendingLessonsCard
                        schoolUuid={schoolUuid}
                        lessons={dashboard.myPendingLessons}
                    />
                )}
            </div>
        </div>
    );
};
