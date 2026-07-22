import { privatePageMetadata } from '@/lib/seo/metadata';
import { toSchoolPolicy } from '@/lib/work-permissions';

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
        requireCapabilitiesAny: ['finances:view', 'pricing:view'],
    });

    return (
        <FinanceOfferPanel
            schoolUuid={uuid}
            policy={toSchoolPolicy(access.schoolDetails)}
        />
    );
};

export default FinanceOfferPage;
