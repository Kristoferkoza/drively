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
    params: Promise<{ slug: string }>;
}) => {
    const { slug } = await params;
    const [{ schoolDetails }, dashboard] = await Promise.all([
        getSchoolAccessOrNotFound(slug),
        getSchoolDashboard(slug),
    ]);

    if (!canAccessOperationTab(schoolDetails, 'proposals')) {
        notFound();
    }
    if (!dashboard) notFound();

    return (
        <PendingInstructorProposalsCard
            schoolSlug={slug}
            proposals={dashboard.pendingInstructorProposals}
        />
    );
};

export default SchoolOperationsProposalsPage;
