import type { Metadata } from 'next';

import { Compass } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { DriverZoneFeaturedSection } from './components/DriverZoneFeaturedSection';
import { DriverZoneHubGrid } from './components/DriverZoneHubGrid';
import { DriverZoneLegalAlertsSection } from './components/DriverZoneLegalAlertsSection';
import { DriverZoneModerationInfo } from './components/DriverZoneModerationInfo';
import { getDriverZonePosts } from './lib/api';
import { DRIVER_ZONE_SECTIONS } from './lib/utils';

export const metadata: Metadata = {
    title: 'Strefa kierowcy',
    description:
        'Materiały edukacyjne, aktualności prawne i oferty pracy dla kandydatów na kierowców oraz kierowców.',
};

export default async function DriverZonePage() {
    const [legalAlerts, featuredPosts] = await Promise.all([
        getDriverZonePosts({
            kind: 'LEGAL_UPDATE',
            legalAlertOnly: true,
            sort: 'NEWEST',
            limit: 2,
            offset: 0,
        }),
        getDriverZonePosts({
            featuredOnly: true,
            sort: 'FEATURED',
            limit: 3,
            offset: 0,
        }),
    ]);

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={Compass}
                title="Strefa kierowcy"
                description="Wybierz obszar, który chcesz przeglądać: materiały, aktualności prawne albo oferty pracy."
                iconColor="green"
            />

            <DriverZoneHubGrid sections={DRIVER_ZONE_SECTIONS} />

            <DriverZoneLegalAlertsSection posts={legalAlerts.items} />

            <DriverZoneFeaturedSection posts={featuredPosts.items} />

            <DriverZoneModerationInfo />
        </div>
    );
}
