import { notFound } from 'next/navigation';

import { privatePageMetadata } from '@/lib/seo/metadata';

import { getSchoolAccessOrNotFound } from '../../lib/access';
import { getSchoolDashboard } from '../../lib/api';
import { SchoolAreaForbidden } from '../../shared/components/SchoolAreaForbidden';
import { canAccessOperationTab } from '../../shared/lib/schoolAreaNavigation';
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
        return (
            <SchoolAreaForbidden
                schoolSlug={slug}
                denied="tab:operations:proposals"
            />
        );
    }
    if (!dashboard) notFound();

    return (
        <PendingInstructorProposalsCard
            marker
            schoolSlug={slug}
            proposals={dashboard.pendingInstructorProposals}
        />
    );
};

export default SchoolOperationsProposalsPage;
