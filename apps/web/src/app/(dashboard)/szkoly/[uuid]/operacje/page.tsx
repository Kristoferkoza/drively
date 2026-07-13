import { notFound } from 'next/navigation';

import { privatePageMetadata } from '@/lib/seo/metadata';

import { canAccessSchoolOperations } from '../_shared/lib/schoolAreaNavigation';
import { getSchoolAccessOrNotFound } from '../lib/access';
import { getSchoolDashboard, getSchoolOperationsInbox } from '../lib/api';
import { OperationsOverview } from './components/OperationsOverview';

export const metadata = privatePageMetadata(
    'Operacje szkoły',
    'Zarządzaj bieżącą pracą szkoły, zadaniami zespołu i wyjątkami w procesach.',
);
const SchoolOperationsPage = async ({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) => {
    const { uuid } = await params;
    const [{ schoolDetails }, dashboard, inbox] = await Promise.all([
        getSchoolAccessOrNotFound(uuid),
        getSchoolDashboard(uuid),
        getSchoolOperationsInbox(uuid),
    ]);

    if (!canAccessSchoolOperations(schoolDetails.permissions)) notFound();
    if (!dashboard) notFound();

    return (
        <OperationsOverview
            schoolDetails={schoolDetails}
            dashboard={dashboard}
            inboxItems={inbox?.items ?? []}
        />
    );
};

export default SchoolOperationsPage;
