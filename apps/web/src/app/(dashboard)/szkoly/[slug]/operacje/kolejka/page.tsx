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
    params: Promise<{ slug: string }>;
}) => {
    const { slug } = await params;
    const [{ schoolDetails }, dashboard] = await Promise.all([
        getSchoolAccessOrNotFound(slug),
        getSchoolDashboard(slug),
    ]);

    if (!canAccessOperationTab(schoolDetails, 'queue')) notFound();
    if (!dashboard) notFound();

    return (
        <WaitingInstructorDashboardCard
            schoolSlug={slug}
            students={dashboard.studentsWaitingForInstructor}
        />
    );
};

export default SchoolOperationsQueuePage;
