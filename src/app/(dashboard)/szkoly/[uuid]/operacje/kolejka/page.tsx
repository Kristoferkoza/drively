import { notFound } from 'next/navigation';

import { privatePageMetadata } from '@/lib/seo/metadata';

import { canAccessOperationTab } from '../../_shared/lib/schoolAreaNavigation';
import { getSchoolAccessOrNotFound } from '../../lib/access';
import { getSchoolDashboard } from '../../lib/api';
import { WaitingInstructorDashboardCard } from '../components/WaitingInstructorDashboardCard';

export const metadata = privatePageMetadata(
    'Kolejka operacyjna',
    'Priorytetyzuj sprawy wymagające obsługi przez zespół szkoły jazdy.',
);
const SchoolOperationsQueuePage = async ({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) => {
    const { uuid } = await params;
    const [{ schoolDetails }, dashboard] = await Promise.all([
        getSchoolAccessOrNotFound(uuid),
        getSchoolDashboard(uuid),
    ]);

    if (!canAccessOperationTab(schoolDetails.permissions, 'queue')) notFound();
    if (!dashboard) notFound();

    return (
        <WaitingInstructorDashboardCard
            schoolUuid={uuid}
            students={dashboard.studentsWaitingForInstructor}
        />
    );
};

export default SchoolOperationsQueuePage;
