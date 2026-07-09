import { privatePageMetadata } from '@/lib/seo/metadata';

import { DriverZonePostDetailsPage } from '../../components/DriverZonePostDetailsPage';

export const metadata = privatePageMetadata(
    'Aktualność kierowcy',
    'Czytaj szczegóły wybranej aktualności i sprawdzaj, co zmienia się dla kierowców.',
);
const DriverZoneLegalUpdateDetailsPage = async ({
    params,
}: {
    params: Promise<{ postUuid: string }>;
}) => {
    const { postUuid } = await params;

    return (
        <DriverZonePostDetailsPage kind="LEGAL_UPDATE" postUuid={postUuid} />
    );
};

export default DriverZoneLegalUpdateDetailsPage;
