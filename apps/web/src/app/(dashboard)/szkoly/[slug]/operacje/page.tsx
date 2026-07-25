import { notFound } from 'next/navigation';

import { privatePageMetadata } from '@/lib/seo/metadata';
import { isForbidden } from '@/server';

import { canAccessOperationsHub } from '../_shared/lib/schoolAreaNavigation';
import { getSchoolAccessOrNotFound } from '../lib/access';
import { getSchoolDashboard, getSchoolOperationsInbox } from '../lib/api';
import { OperationsOverview } from './components/OperationsOverview';

export const metadata = privatePageMetadata(
    'Operacje szkoły',
    'Zarządzaj bieżącą pracą szkoły, zadaniami zespołu i wyjątkami w procesach.',
);

const INBOX_PREVIEW_LIMIT = 6;

const SchoolOperationsPage = async ({
    params,
}: {
    params: Promise<{ slug: string }>;
}) => {
    const { slug } = await params;
    const [{ schoolDetails }, dashboard, inbox] = await Promise.all([
        getSchoolAccessOrNotFound(slug),
        getSchoolDashboard(slug),
        // The card previews the most pressing cases; the full filtered list
        // lives in the "Skrzynka" tab (L26-OPS-02).
        getSchoolOperationsInbox(slug, { limit: INBOX_PREVIEW_LIMIT }),
    ]);

    if (!canAccessOperationsHub(schoolDetails)) notFound();
    if (!dashboard) notFound();

    const inboxForbidden = isForbidden(inbox);

    return (
        <OperationsOverview
            schoolDetails={schoolDetails}
            dashboard={dashboard}
            inboxItems={inboxForbidden ? [] : (inbox?.items ?? [])}
            inboxTotalCount={inboxForbidden ? 0 : (inbox?.counts.total ?? 0)}
            inboxForbidden={inboxForbidden}
        />
    );
};

export default SchoolOperationsPage;
