import { privatePageMetadata } from '@/lib/seo/metadata';

import { getSchoolAccessOrNotFound } from '../../lib/access';
import { FinanceOfferPanel } from '../components/FinanceOfferPanel';

export const metadata = privatePageMetadata(
    'Oferta szkoły',
    'Ustawiaj ofertę kursów, usług i pakietów dostępnych dla kursantów szkoły jazdy.',
);
const FinanceOfferPage = async ({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) => {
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
};

export default FinanceOfferPage;
