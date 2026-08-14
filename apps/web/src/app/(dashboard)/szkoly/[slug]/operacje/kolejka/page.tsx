import { notFound } from 'next/navigation';

import { privatePageMetadata } from '@/lib/seo/metadata';

import { getSchoolAccessOrNotFound } from '../../lib/access';
import { getSchoolDashboard } from '../../lib/api';
import { SchoolAreaForbidden } from '../../shared/components/SchoolAreaForbidden';
import { canAccessOperationTab } from '../../shared/lib/schoolAreaNavigation';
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

    if (!canAccessOperationTab(schoolDetails, 'queue')) {
        return (
            <SchoolAreaForbidden
                schoolSlug={slug}
                denied="tab:operations:queue"
            />
        );
    }
    if (!dashboard) notFound();

    return (
        <WaitingInstructorDashboardCard
            marker
            schoolSlug={slug}
            students={dashboard.studentsWaitingForInstructor}
        />
    );
};

export default SchoolOperationsQueuePage;
