import type { Metadata } from 'next';

import type { SearchParams } from 'nuqs/server';

import { DriverZoneKindPage } from '../components/DriverZoneKindPage';

export const metadata: Metadata = {
    title: 'Oferty pracy - Strefa kierowcy',
};

export default function DriverZoneJobOffersPage({
    searchParams,
}: {
    searchParams: Promise<SearchParams>;
}) {
    return <DriverZoneKindPage kind="JOB_OFFER" searchParams={searchParams} />;
}
