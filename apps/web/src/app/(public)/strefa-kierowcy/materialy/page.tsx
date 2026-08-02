import type { Metadata } from 'next';

import type { SearchParams } from 'nuqs/server';

import { driverZoneRoutes } from '@/lib/routes';
import { publicPageMetadata } from '@/lib/seo/metadata';

import { PublicDriverZoneKindPage } from '../components/PublicDriverZoneKindPage';

export const metadata: Metadata = publicPageMetadata({
    title: 'Materiały do nauki jazdy - poradniki, filmy, checklisty',
    description:
        'Poradniki, filmy i checklisty od instruktorów i twórców zewnętrznych, na każdy etap kursu prawa jazdy. Czytasz bez zakładania konta.',
    canonical: driverZoneRoutes.educationalMaterials.format(),
});

const PublicDriverZoneMaterialsPage = ({
    searchParams,
}: {
    searchParams: Promise<SearchParams>;
}) => (
    <PublicDriverZoneKindPage
        kind="EDUCATIONAL_MATERIAL"
        searchParams={searchParams}
    />
);

export default PublicDriverZoneMaterialsPage;
