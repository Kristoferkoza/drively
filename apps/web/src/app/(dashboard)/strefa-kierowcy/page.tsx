import type { Metadata } from 'next';

import { DashboardHeader } from '@/components/DashboardHeader';

import { DriverZoneFeaturedSection } from './components/DriverZoneFeaturedSection';
import { DriverZoneHubGrid } from './components/DriverZoneHubGrid';
import { DriverZoneLegalAlertsSection } from './components/DriverZoneLegalAlertsSection';
import { DriverZoneModerationInfo } from './components/DriverZoneModerationInfo';
import { DriverZoneTopicGrid } from './components/DriverZoneTopicGrid';
import { DriverZoneLearnerJourneyPreview } from './components/learner-journey/DriverZoneLearnerJourneyPreview';
import { getLearnerJourneyCourseFacts } from './components/learner-journey/learnerJourneyCourseFacts';
import {
    getLearnerJourneyChecklist,
    getLearnerJourneyChecklistSummary,
    getLearnerJourneyProfile,
} from './components/learner-journey/learnerJourneyData';
import { getDriverZonePosts } from './lib/api';
import { DRIVER_ZONE_SECTIONS, DRIVER_ZONE_TOPICS } from './lib/utils';

export const metadata: Metadata = {
    title: 'Strefa kierowcy',
    description:
        'Materiały edukacyjne, aktualności prawne i oferty pracy dla kandydatów na kierowców oraz kierowców.',
};

const DriverZonePage = async () => {
    const [legalAlerts, featuredPosts, courseFacts] = await Promise.all([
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
        getLearnerJourneyCourseFacts(),
    ]);

    const learnerJourneyProfile = getLearnerJourneyProfile(courseFacts);
    const learnerJourneyChecklist = getLearnerJourneyChecklist(
        learnerJourneyProfile.activeStepId,
    );
    const learnerJourneyChecklistSummary = getLearnerJourneyChecklistSummary(
        learnerJourneyChecklist,
    );

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Strefa kierowcy"
                description="Wybierz obszar, który chcesz przeglądać: materiały do nauki albo aktualności prawne."
            />

            <DriverZoneLearnerJourneyPreview
                profile={learnerJourneyProfile}
                checklistSummary={learnerJourneyChecklistSummary}
            />

            <DriverZoneHubGrid sections={DRIVER_ZONE_SECTIONS} />

            <DriverZoneTopicGrid topics={DRIVER_ZONE_TOPICS} />

            <DriverZoneLegalAlertsSection posts={legalAlerts.items} />

            <DriverZoneFeaturedSection posts={featuredPosts.items} />

            <DriverZoneModerationInfo />
        </div>
    );
};

export default DriverZonePage;
