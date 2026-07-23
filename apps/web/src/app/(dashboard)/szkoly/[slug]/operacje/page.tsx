import { notFound } from 'next/navigation';

import { privatePageMetadata } from '@/lib/seo/metadata';

import { canAccessOperationsHub } from '../_shared/lib/schoolAreaNavigation';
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
    params: Promise<{ slug: string }>;
}) => {
    const { slug } = await params;
    const [{ schoolDetails }, dashboard, inbox] = await Promise.all([
        getSchoolAccessOrNotFound(slug),
        getSchoolDashboard(slug),
        getSchoolOperationsInbox(slug),
    ]);

    if (!canAccessOperationsHub(schoolDetails)) notFound();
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
