import type { Metadata } from 'next';

import type { SearchParams } from 'nuqs/server';

import { DriverZoneKindPage } from '../components/DriverZoneKindPage';

export const metadata: Metadata = {
    title: 'Materiały edukacyjne - Strefa kierowcy',
};

export default function DriverZoneEducationalMaterialsPage({
    searchParams,
}: {
    searchParams: Promise<SearchParams>;
}) {
    return (
        <DriverZoneKindPage
            kind="EDUCATIONAL_MATERIAL"
            searchParams={searchParams}
        />
    );
}
