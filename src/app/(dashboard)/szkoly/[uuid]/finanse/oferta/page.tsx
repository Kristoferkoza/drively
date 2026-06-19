import { getSchoolAccessOrNotFound } from '../../lib/access';
import { FinanceOfferPanel } from '../components/FinanceOfferPanel';

export default async function FinanceOfferPage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;
    const access = await getSchoolAccessOrNotFound(uuid, {
        requireGroupsAny: ['financeView', 'pricingView'],
    });

    return (
        <FinanceOfferPanel
            schoolUuid={uuid}
            permissions={access.schoolDetails.permissions}
        />
    );
}
