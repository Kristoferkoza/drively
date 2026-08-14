import type { Metadata } from 'next';

import { DashboardHeader } from '@/components/DashboardHeader';

import { DriverZoneHubGrid } from './components/DriverZoneHubGrid';
import { DriverZoneLegalAlertsSection } from './components/DriverZoneLegalAlertsSection';
import { DriverZoneTopicGrid } from './components/DriverZoneTopicGrid';
import { DriverZoneAfterPassingSection } from './components/panel/DriverZoneAfterPassingSection';
import { DriverZoneDeadlinesSection } from './components/panel/DriverZoneDeadlinesSection';
import { DriverZoneNowSection } from './components/panel/DriverZoneNowSection';
import { DriverZoneStateHeader } from './components/panel/DriverZoneStateHeader';
import { DriverZoneWaitingSection } from './components/panel/DriverZoneWaitingSection';
import { getDriverZonePosts, getDriverZoneReminders } from './lib/api';
import { getDriverZonePanelData } from './lib/panel/activeCourse';
import {
    getDriverZoneDeadlines,
    getTemporaryLicenceWindow,
} from './lib/panel/deadlines';
import { getDriverZoneMoves } from './lib/panel/nextMoves';
import { getDriverZoneWaitingTracks } from './lib/panel/waitingTracks';
import { DRIVER_ZONE_SECTIONS, DRIVER_ZONE_TOPICS } from './lib/utils';

export const metadata: Metadata = {
    title: 'Strefa kierowcy',
    description:
        'Twoje formalności, terminy i droga do prawa jazdy w jednym miejscu.',
};

const DriverZonePage = async () => {
    const [legalAlerts, panel, reminders] = await Promise.all([
        getDriverZonePosts({
            kind: 'LEGAL_UPDATE',
            legalAlertOnly: true,
            sort: 'NEWEST',
            limit: 2,
            offset: 0,
        }),
        getDriverZonePanelData(),
        getDriverZoneReminders(),
    ]);

    const now = new Date();
    const moves = getDriverZoneMoves({
        readiness: panel.readiness,
        course: panel.course,
        now,
    });
    const waiting = getDriverZoneWaitingTracks({
        readiness: panel.readiness,
        course: panel.course,
        now,
    });
    const deadlines = getDriverZoneDeadlines({
        course: panel.course,
        reminders,
        now,
    });
    const temporaryLicence = getTemporaryLicenceWindow(panel.course, now);

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Strefa kierowcy"
                description="Co masz teraz zrobić, na kogo czekasz i jak wygląda cała droga do prawa jazdy."
            />

            <DriverZoneStateHeader
                course={panel.course}
                readiness={panel.readiness}
                moves={moves}
                waiting={waiting}
                activeCourseCount={panel.activeCourseCount}
                failed={panel.failed}
            />

            <DriverZoneNowSection moves={moves} />

            <DriverZoneWaitingSection tracks={waiting} />

            <DriverZoneDeadlinesSection deadlines={deadlines} />

            <DriverZoneAfterPassingSection window={temporaryLicence} />

            <DriverZoneHubGrid sections={DRIVER_ZONE_SECTIONS} />

            <DriverZoneTopicGrid topics={DRIVER_ZONE_TOPICS} />

            <DriverZoneLegalAlertsSection posts={legalAlerts.items} />
        </div>
    );
};

export default DriverZonePage;
