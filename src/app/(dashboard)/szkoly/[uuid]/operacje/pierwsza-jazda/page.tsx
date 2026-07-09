import { notFound } from 'next/navigation';

import { privatePageMetadata } from '@/lib/seo/metadata';

import { canAccessOperationTab } from '../../_shared/lib/schoolAreaNavigation';
import { getSchoolAccessOrNotFound } from '../../lib/access';
import { getSchoolDashboard } from '../../lib/api';
import { FirstLessonPlanningCard } from '../components/FirstLessonPlanningCard';

export const metadata = privatePageMetadata(
    'Pierwsza jazda',
    'Koordynuj pierwsze jazdy kursantów i dbaj o płynny start praktyki.',
);
const SchoolOperationsFirstLessonPage = async ({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) => {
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
};

export default SchoolOperationsFirstLessonPage;
