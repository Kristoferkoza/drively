import type { Metadata } from 'next';

import { DriverZoneKindPage } from '../components/DriverZoneKindPage';

export const metadata: Metadata = {
    title: 'Oferty pracy - Strefa kierowcy',
};

export default function DriverZoneJobOffersPage() {
    return <DriverZoneKindPage kind="JOB_OFFER" />;
}
