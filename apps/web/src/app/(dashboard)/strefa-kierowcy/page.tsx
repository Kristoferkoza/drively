import type { Metadata } from 'next';

import { DashboardHeader } from '@/components/DashboardHeader';

import { DriverZoneHubGrid } from './components/DriverZoneHubGrid';
import { DriverZoneLegalAlertsSection } from './components/DriverZoneLegalAlertsSection';
import { DriverZoneTopicGrid } from './components/DriverZoneTopicGrid';
import { getDriverZonePosts } from './lib/api';
import { DRIVER_ZONE_SECTIONS, DRIVER_ZONE_TOPICS } from './lib/utils';

export const metadata: Metadata = {
    title: 'Strefa kierowcy',
    description:
        'Twoje formalności, terminy i droga do prawa jazdy w jednym miejscu.',
};

const DriverZonePage = async () => {
    const legalAlerts = await getDriverZonePosts({
        kind: 'LEGAL_UPDATE',
        legalAlertOnly: true,
        sort: 'NEWEST',
        limit: 2,
        offset: 0,
    });

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Strefa kierowcy"
                description="Wybierz obszar, który chcesz przeglądać: materiały do nauki albo aktualności prawne."
            />

            <DriverZoneHubGrid sections={DRIVER_ZONE_SECTIONS} />

            <DriverZoneTopicGrid topics={DRIVER_ZONE_TOPICS} />

            <DriverZoneLegalAlertsSection posts={legalAlerts.items} />
        </div>
    );
};

export default DriverZonePage;
