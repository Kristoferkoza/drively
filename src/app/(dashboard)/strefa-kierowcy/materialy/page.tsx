import type { Metadata } from 'next';

import { DriverZoneKindPage } from '../components/DriverZoneKindPage';

export const metadata: Metadata = {
    title: 'Materiały edukacyjne - Strefa kierowcy',
};

export default function DriverZoneEducationalMaterialsPage() {
    return <DriverZoneKindPage kind="EDUCATIONAL_MATERIAL" />;
}
