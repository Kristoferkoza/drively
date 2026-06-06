import type { Metadata } from 'next';

import { Compass } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { DriverZoneHubGrid } from './components/DriverZoneHubGrid';
import { DriverZoneModerationInfo } from './components/DriverZoneModerationInfo';
import { DRIVER_ZONE_SECTIONS } from './lib/utils';

export const metadata: Metadata = {
    title: 'Strefa kierowcy',
    description:
        'Materiały edukacyjne, aktualności prawne i oferty pracy dla kandydatów na kierowców oraz kierowców.',
};

export default function DriverZonePage() {
    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={Compass}
                title="Strefa kierowcy"
                description="Wybierz obszar, który chcesz przeglądać: materiały, aktualności prawne albo oferty pracy."
                iconColor="green"
            />

            <DriverZoneHubGrid sections={DRIVER_ZONE_SECTIONS} />

            <DriverZoneModerationInfo />
        </div>
    );
}
