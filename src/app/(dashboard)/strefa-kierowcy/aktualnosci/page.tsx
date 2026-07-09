import type { Metadata } from 'next';

import type { SearchParams } from 'nuqs/server';

import { DriverZoneKindPage } from '../components/DriverZoneKindPage';

export const metadata: Metadata = {
    title: 'Aktualności prawne - Strefa kierowcy',
};

const DriverZoneLegalUpdatesPage = ({
    searchParams,
}: {
    searchParams: Promise<SearchParams>;
}) => {
    return (
        <DriverZoneKindPage kind="LEGAL_UPDATE" searchParams={searchParams} />
    );
};

export default DriverZoneLegalUpdatesPage;
