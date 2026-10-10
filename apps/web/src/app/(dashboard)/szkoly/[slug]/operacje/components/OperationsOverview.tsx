import { Heading } from '@/components/Heading';

import type { SchoolDetails } from '../../lib/schemas';
import type { SchoolDashboardData } from '../../lib/schemas/dashboard';
import {
    canAccessFirstLessonPlanning,
    canAccessOperationTab,
} from '../../shared/lib/school-area-navigation';
import type {
    OperationsInboxItem,
    OperationsInboxResponse,
} from '../lib/schemas';
import { FirstLessonPlanningCard } from './FirstLessonPlanningCard';
import { OperationsInboxCard } from './OperationsInboxCard';
import { WaitingInstructorDashboardCard } from './WaitingInstructorDashboardCard';

export const OperationsOverview = ({
    schoolDetails,
    dashboard,
    inboxItems,
    inboxTotalCount,
    inboxTotalByBucket,
    inboxForbidden = false,
}: {
    schoolDetails: SchoolDetails;
    dashboard: SchoolDashboardData;
    inboxItems: OperationsInboxItem[];
    inboxTotalCount: number;
    inboxTotalByBucket: OperationsInboxResponse['totalByBucket'];
    inboxForbidden?: boolean;
}) => {
    const schoolSlug = schoolDetails.slug;
    const showQueue = canAccessOperationTab(schoolDetails, 'queue');
    const showFirstLesson = canAccessFirstLessonPlanning(schoolDetails);

    return (
        <div className="space-y-5">
            <div className="space-y-1">
                <Heading level={2}>Do zrobienia</Heading>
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
                        totalCount={dashboard.studentsWaitingForInstructorCount}
                    />
                )}

                {showFirstLesson && (
                    <FirstLessonPlanningCard
                        schoolSlug={schoolSlug}
                        students={dashboard.studentsWithoutFirstLesson}
                        totalCount={dashboard.studentsWithoutFirstLessonCount}
                    />
                )}

                <OperationsInboxCard
                    items={inboxItems}
                    totalCount={inboxTotalCount}
                    totalByBucket={inboxTotalByBucket}
                    schoolSlug={schoolSlug}
                    forbidden={inboxForbidden}
                />
            </div>
        </div>
    );
};
