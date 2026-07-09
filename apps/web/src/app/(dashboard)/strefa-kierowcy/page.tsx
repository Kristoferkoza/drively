import type { Metadata } from 'next';
import Link from 'next/link';

import {
    ClipboardList,
    Compass,
    SlidersHorizontal,
    Sparkles,
} from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { Button } from '@/components/ui/button';

import { driverZoneRoutes } from '@/lib/routes';

import { DriverZoneFeaturedSection } from './components/DriverZoneFeaturedSection';
import { DriverZoneHubGrid } from './components/DriverZoneHubGrid';
import { DriverZoneLegalAlertsSection } from './components/DriverZoneLegalAlertsSection';
import { DriverZoneModerationInfo } from './components/DriverZoneModerationInfo';
import { DriverZoneTopicGrid } from './components/DriverZoneTopicGrid';
import { DriverZoneLearnerJourneyPreview } from './components/learner-journey/DriverZoneLearnerJourneyPreview';
import {
    getLearnerJourneyChecklist,
    getLearnerJourneyChecklistSummary,
    getLearnerJourneyProfile,
} from './components/learner-journey/learnerJourneyData';
import { getDriverZonePosts, getDriverZoneUserPreferences } from './lib/api';
import { DRIVER_ZONE_SECTIONS, DRIVER_ZONE_TOPICS } from './lib/utils';

export const metadata: Metadata = {
    title: 'Strefa kierowcy',
    description:
        'Materiały edukacyjne, aktualności prawne i oferty pracy dla kandydatów na kierowców oraz kierowców.',
};

const DriverZonePage = async () => {
    const [legalAlerts, featuredPosts, preferences] = await Promise.all([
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
        getDriverZoneUserPreferences(),
    ]);

    const learnerJourneyProfile = getLearnerJourneyProfile(preferences);
    const learnerJourneyChecklist = getLearnerJourneyChecklist(
        preferences,
        learnerJourneyProfile.activeStepId,
    );
    const learnerJourneyChecklistSummary = getLearnerJourneyChecklistSummary(
        learnerJourneyChecklist,
    );

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={Compass}
                title="Strefa kierowcy"
                description="Wybierz obszar, który chcesz przeglądać: materiały, aktualności prawne albo oferty pracy."
                iconColor="green"
            >
                <div className="flex flex-wrap gap-2">
                    <Button asChild size="sm" variant="outline">
                        <Link href={driverZoneRoutes.forMe.format()}>
                            <Sparkles
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            Dla mnie
                        </Link>
                    </Button>
                    <Button asChild size="sm" variant="outline">
                        <Link href={driverZoneRoutes.preferences.format()}>
                            <SlidersHorizontal
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            Preferencje
                        </Link>
                    </Button>
                    <Button asChild size="sm" variant="outline">
                        <Link href={driverZoneRoutes.mySubmissions.format()}>
                            <ClipboardList
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            Moje zgłoszenia
                        </Link>
                    </Button>
                </div>
            </DashboardHeader>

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
