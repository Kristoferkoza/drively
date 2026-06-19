import { notFound } from 'next/navigation';

import { canAccessFinanceTab } from '../../_shared/lib/schoolAreaNavigation';
import { getSchoolAccessOrNotFound } from '../../lib/access';
import { FinanceOfferPanel } from '../components/FinanceOfferPanel';
import { FinancesAreaShell } from '../components/FinancesAreaShell';

export default async function FinanceOfferPage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;
    const access = await getSchoolAccessOrNotFound(uuid, {
        requireGroupsAny: ['financeView'],
    });

    if (!canAccessFinanceTab(access.schoolDetails.permissions, 'offer')) {
        notFound();
    }

    return (
        <FinancesAreaShell
            schoolUuid={uuid}
            permissions={access.schoolDetails.permissions}
        >
            <FinanceOfferPanel schoolUuid={uuid} />
        </FinancesAreaShell>
    );
}
