import { privatePageMetadata } from '@/lib/seo/metadata';

import { PendingInstructorProposalsCard } from '../components/PendingInstructorProposalsCard';
import { renderOperationsTabPage } from '../lib/render-operations-tab-page';

export const metadata = privatePageMetadata(
    'Propozycje instruktora',
    'Obsługuj propozycje terminów i decyzje związane z grafikiem jazd.',
);

export default renderOperationsTabPage({
    tab: 'proposals',
    denied: 'tab:operations:proposals',
    render: (dashboard, schoolSlug) => (
        <PendingInstructorProposalsCard
            marker
            schoolSlug={schoolSlug}
            proposals={dashboard.pendingInstructorProposals}
            totalCount={dashboard.pendingInstructorProposalsCount}
        />
    ),
});
