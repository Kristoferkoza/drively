import type { Metadata } from 'next';

import { DashboardHeader } from '@/components/DashboardHeader';
import { CandidateProfileSummary } from '@/components/candidate-profile';

import { getMyCandidateProfiles } from '@/lib/candidate-profile/api';

import { DriverZoneAfterPassingSection } from './components/panel/DriverZoneAfterPassingSection';
import { DriverZoneDeadlinesSection } from './components/panel/DriverZoneDeadlinesSection';
import { DriverZoneLibraryLinks } from './components/panel/DriverZoneLibraryLinks';
import { DriverZoneNowSection } from './components/panel/DriverZoneNowSection';
import { DriverZoneRoadmap } from './components/panel/DriverZoneRoadmap';
import { DriverZoneStateHeader } from './components/panel/DriverZoneStateHeader';
import { DriverZoneWaitingSection } from './components/panel/DriverZoneWaitingSection';
import { getDriverZoneReminders, getLearnerDeclarations } from './lib/api';
import { getDriverZonePanelData } from './lib/panel/active-course';
import {
    getDriverZoneDeadlines,
    getTemporaryLicenceWindow,
} from './lib/panel/deadlines';
import { getDriverZoneMoves } from './lib/panel/next-moves';
import { getDriverZoneRoadmap } from './lib/panel/roadmap';
import { getDriverZoneWaitingTracks } from './lib/panel/waiting-tracks';

export const metadata: Metadata = {
    title: 'Strefa kierowcy',
    description:
        'Twoje formalności, terminy i droga do prawa jazdy w jednym miejscu.',
};

const DriverZonePage = async () => {
    const [panel, reminders, declarations, candidateProfiles] =
        await Promise.all([
            getDriverZonePanelData(),
            getDriverZoneReminders(),
            getLearnerDeclarations(),
            getMyCandidateProfiles(),
        ]);

    const now = new Date();
    const moves = getDriverZoneMoves({
        readiness: panel.readiness,
        course: panel.course,
        lessonCards: panel.lessonCards,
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
    const roadmap = getDriverZoneRoadmap({
        readiness: panel.readiness,
        course: panel.course,
    });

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

            <CandidateProfileSummary profiles={candidateProfiles} />

            <DriverZoneAfterPassingSection window={temporaryLicence} />

            <DriverZoneRoadmap rows={roadmap} declarations={declarations} />

            <DriverZoneLibraryLinks />
        </div>
    );
};

export default DriverZonePage;
