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
    params: Promise<{ slug: string }>;
}) => {
    const { slug } = await params;
    const access = await getSchoolAccessOrNotFound(slug, {
        requireCapabilitiesAny: ['finances:view', 'pricing:view'],
    });

    return (
        <FinanceOfferPanel
            schoolSlug={slug}
            policy={toSchoolPolicy(access.schoolDetails)}
        />
    );
};

export default FinanceOfferPage;
