import type { SchoolDashboardData } from '../../lib/dashboard-schemas';
import type { SchoolDetails } from '../../lib/schemas';
import {
    canAccessFirstLessonPlanning,
    canAccessOperationTab,
} from '../../shared/lib/schoolAreaNavigation';
import type { OperationsInboxItem } from '../lib/operationsInboxSchemas';
import { FirstLessonPlanningCard } from './FirstLessonPlanningCard';
import { OperationsInboxCard } from './OperationsInboxCard';
import { WaitingInstructorDashboardCard } from './WaitingInstructorDashboardCard';

export const OperationsOverview = ({
    schoolDetails,
    dashboard,
    inboxItems,
    inboxTotalCount,
    inboxForbidden = false,
}: {
    schoolDetails: SchoolDetails;
    dashboard: SchoolDashboardData;
    inboxItems: OperationsInboxItem[];
    inboxTotalCount: number;
    inboxForbidden?: boolean;
}) => {
    const schoolSlug = schoolDetails.slug;
    const showQueue = canAccessOperationTab(schoolDetails, 'queue');
    const showFirstLesson = canAccessFirstLessonPlanning(schoolDetails);

    return (
        <div className="space-y-5">
            <div className="space-y-1">
                <h2 className="font-heading text-lg font-bold">Do zrobienia</h2>
                <p className="text-muted-foreground text-sm">
                    Najważniejsze sprawy operacyjne zebrane w jednym miejscu.
                    Szczegóły znajdziesz w zakładkach powyżej.
                </p>
            </div>

            <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                {showQueue && (
                    <WaitingInstructorDashboardCard
                        schoolSlug={schoolSlug}
                        students={dashboard.studentsWaitingForInstructor}
                    />
                )}

                {showFirstLesson && (
                    <FirstLessonPlanningCard
                        schoolSlug={schoolSlug}
                        students={dashboard.studentsWithoutFirstLesson}
                    />
                )}

                <OperationsInboxCard
                    items={inboxItems}
                    totalCount={inboxTotalCount}
                    schoolSlug={schoolSlug}
                    forbidden={inboxForbidden}
                />
            </div>
        </div>
    );
};
