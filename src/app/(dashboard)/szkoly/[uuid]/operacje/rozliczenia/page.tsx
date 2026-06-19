import { notFound } from 'next/navigation';

import { canAccessOperationTab } from '../../_shared/lib/schoolAreaNavigation';
import { getSchoolAccessOrNotFound } from '../../lib/access';
import { getSchoolDashboard } from '../../lib/api';
import { MyPendingLessonsCard } from '../components/MyPendingLessonsCard';

export default async function SchoolOperationsSettlementsPage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;
    const [{ schoolDetails }, dashboard] = await Promise.all([
        getSchoolAccessOrNotFound(uuid),
        getSchoolDashboard(uuid),
    ]);

    if (
        !canAccessOperationTab(schoolDetails.permissions, 'lessonSettlements')
    ) {
        notFound();
    }
    if (!dashboard) notFound();

    return (
        <MyPendingLessonsCard
            schoolUuid={uuid}
            lessons={dashboard.myPendingLessons}
        />
    );
}
