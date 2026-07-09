import { notFound } from 'next/navigation';

import { privatePageMetadata } from '@/lib/seo/metadata';

import { canAccessOperationTab } from '../../_shared/lib/schoolAreaNavigation';
import { getSchoolAccessOrNotFound } from '../../lib/access';
import { getSchoolDashboard } from '../../lib/api';
import { PendingInstructorProposalsCard } from '../components/PendingInstructorProposalsCard';

export const metadata = privatePageMetadata(
    'Propozycje terminów',
    'Obsługuj propozycje terminów i decyzje związane z grafikiem jazd.',
);
const SchoolOperationsProposalsPage = async ({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) => {
    const { uuid } = await params;
    const [{ schoolDetails }, dashboard] = await Promise.all([
        getSchoolAccessOrNotFound(uuid),
        getSchoolDashboard(uuid),
    ]);

    if (!canAccessOperationTab(schoolDetails.permissions, 'proposals')) {
        notFound();
    }
    if (!dashboard) notFound();

    return (
        <PendingInstructorProposalsCard
            schoolUuid={uuid}
            proposals={dashboard.pendingInstructorProposals}
        />
    );
};

export default SchoolOperationsProposalsPage;
