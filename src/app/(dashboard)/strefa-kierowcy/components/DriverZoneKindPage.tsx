import { DashboardHeader } from '@/components/DashboardHeader';

import { driverZoneRoutes } from '@/lib/routes';

import { getDriverZonePosts } from '../lib/api';
import type { DriverZonePostKind } from '../lib/schemas';
import { getDriverZoneSectionByKind } from '../lib/utils';
import { DriverZoneModerationInfo } from './DriverZoneModerationInfo';
import { DriverZoneSection } from './DriverZoneSection';

interface DriverZoneKindPageProps {
    kind: DriverZonePostKind;
}

export const DriverZoneKindPage = async ({ kind }: DriverZoneKindPageProps) => {
    const section = getDriverZoneSectionByKind(kind);
    const posts = await getDriverZonePosts({
        kind: section.kind,
        limit: 24,
        offset: 0,
    });

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={section.icon}
                title={section.title}
                description={section.detailsDescription}
                iconColor={section.color}
                backLinkHref={driverZoneRoutes.hub.format()}
                backLinkText="Wróć do Strefy kierowcy"
            />

            <DriverZoneModerationInfo />

            <DriverZoneSection
                section={section}
                posts={posts.items}
                showHeader={false}
            />
        </div>
    );
};
