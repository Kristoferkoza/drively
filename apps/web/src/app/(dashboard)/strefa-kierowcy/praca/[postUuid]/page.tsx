import { privatePageMetadata } from '@/lib/seo/metadata';

import { DriverZonePostDetailsPage } from '../../components/DriverZonePostDetailsPage';

export const metadata = privatePageMetadata(
    'Oferta pracy dla kierowcy',
    'Zobacz szczegóły oferty pracy i oceń, czy pasuje do Twoich planów zawodowych.',
);
const DriverZoneJobOfferDetailsPage = async ({
    params,
}: {
    params: Promise<{ postUuid: string }>;
}) => {
    const { postUuid } = await params;

    return <DriverZonePostDetailsPage kind="JOB_OFFER" postUuid={postUuid} />;
};

export default DriverZoneJobOfferDetailsPage;
