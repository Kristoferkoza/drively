import { privatePageMetadata } from '@/lib/seo/metadata';

import { DriverZonePostDetailsPage } from '../../components/DriverZonePostDetailsPage';

export const metadata = privatePageMetadata(
    'Materiał edukacyjny',
    'Otwórz wybrany materiał edukacyjny i wykorzystaj go w przygotowaniach do jazdy lub egzaminu.',
);
const DriverZoneEducationalMaterialDetailsPage = async ({
    params,
}: {
    params: Promise<{ postUuid: string }>;
}) => {
    const { postUuid } = await params;

    return (
        <DriverZonePostDetailsPage
            kind="EDUCATIONAL_MATERIAL"
            postUuid={postUuid}
        />
    );
};

export default DriverZoneEducationalMaterialDetailsPage;
