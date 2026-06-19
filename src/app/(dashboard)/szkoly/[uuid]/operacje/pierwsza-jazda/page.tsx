import { notFound } from 'next/navigation';

import { canAccessOperationTab } from '../../_shared/lib/schoolAreaNavigation';
import { getSchoolAccessOrNotFound } from '../../lib/access';
import { getSchoolDashboard } from '../../lib/api';
import { FirstLessonPlanningCard } from '../components/FirstLessonPlanningCard';

export default async function SchoolOperationsFirstLessonPage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;
    const [{ schoolDetails }, dashboard] = await Promise.all([
        getSchoolAccessOrNotFound(uuid),
        getSchoolDashboard(uuid),
    ]);

    if (!canAccessOperationTab(schoolDetails.permissions, 'firstLesson')) {
        notFound();
    }
    if (!dashboard) notFound();

    return (
        <FirstLessonPlanningCard
            schoolUuid={uuid}
            students={dashboard.studentsWithoutFirstLesson}
        />
    );
}
