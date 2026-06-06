import type { Metadata } from 'next';

import { DriverZoneKindPage } from '../components/DriverZoneKindPage';

export const metadata: Metadata = {
    title: 'Aktualności prawne - Strefa kierowcy',
};

export default function DriverZoneLegalUpdatesPage() {
    return <DriverZoneKindPage kind="LEGAL_UPDATE" />;
}
