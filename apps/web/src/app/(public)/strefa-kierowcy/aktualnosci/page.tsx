import type { Metadata } from 'next';

import type { SearchParams } from 'nuqs/server';

import { driverZoneRoutes } from '@/lib/routes';
import { publicPageMetadata } from '@/lib/seo/metadata';

import { PublicDriverZoneKindPage } from '../components/PublicDriverZoneKindPage';

export const metadata: Metadata = publicPageMetadata({
    title: 'Aktualności prawne dla kierowców - zmiany w przepisach',
    description:
        'Zmiany prawne, które dotyczą kursantów i kierowców: nowe przepisy, terminy i to, co realnie się zmienia. Czytasz bez zakładania konta.',
    canonical: driverZoneRoutes.legalUpdates.format(),
});

const PublicDriverZoneLegalUpdatesPage = ({
    searchParams,
}: {
    searchParams: Promise<SearchParams>;
}) => (
    <PublicDriverZoneKindPage kind="LEGAL_UPDATE" searchParams={searchParams} />
);

export default PublicDriverZoneLegalUpdatesPage;
