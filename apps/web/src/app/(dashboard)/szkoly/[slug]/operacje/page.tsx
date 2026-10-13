import { notFound, redirect } from 'next/navigation';

import { privatePageMetadata } from '@/lib/seo/metadata';
import { toSchoolPolicy } from '@/lib/work-permissions';
import { isForbidden } from '@/server';

import { getSchoolAccessOrNotFound } from '../lib/access';
import {
    getSchoolDashboard,
    getSchoolOperationsInbox,
} from '../lib/api/school';
import {
    canAccessOperationsOverview,
    getDefaultOperationsAreaHref,
} from '../shared/lib/school-area-navigation-access';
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
    const { schoolDetails } = await getSchoolAccessOrNotFound(slug);
    const policy = toSchoolPolicy(schoolDetails);
    // A direct address or a back link still lands where this reader can work.
    if (!canAccessOperationsOverview(policy)) {
        redirect(getDefaultOperationsAreaHref(slug, policy));
    }
    const [dashboard, inbox] = await Promise.all([
        getSchoolDashboard(slug),
        // The card previews the most pressing cases; the full filtered list
        // lives in the "Skrzynka" tab.
        getSchoolOperationsInbox(slug, { limit: INBOX_PREVIEW_LIMIT }),
    ]);

    if (!dashboard) notFound();

    const inboxForbidden = isForbidden(inbox);

    return (
        <OperationsOverview
            schoolDetails={schoolDetails}
            dashboard={dashboard}
            inboxItems={inboxForbidden ? [] : (inbox?.items ?? [])}
            inboxTotalCount={inboxForbidden ? 0 : (inbox?.counts.total ?? 0)}
            inboxTotalByBucket={
                inboxForbidden ? [] : (inbox?.totalByBucket ?? [])
            }
            inboxForbidden={inboxForbidden}
        />
    );
};

export default SchoolOperationsPage;
