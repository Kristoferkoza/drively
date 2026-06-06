import type { Metadata } from 'next';

import { Compass } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { DriverZoneModerationInfo } from './components/DriverZoneModerationInfo';
import { DriverZoneSection } from './components/DriverZoneSection';
import { getDriverZonePosts } from './lib/api';
import { DRIVER_ZONE_SECTIONS, getDriverZoneSectionPosts } from './lib/utils';

export const metadata: Metadata = {
    title: 'Strefa kierowcy',
    description:
        'Materiały edukacyjne, aktualności prawne i oferty pracy dla kandydatów na kierowców oraz kierowców.',
};

export default async function DriverZonePage() {
    const posts = await getDriverZonePosts({ limit: 12, offset: 0 });

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={Compass}
                title="Strefa kierowcy"
                description="Jedno miejsce na wiedzę, sprawdzone komunikaty i możliwości rozwoju po kursie."
                iconColor="green"
            />

            <DriverZoneModerationInfo />

            <div className="space-y-8">
                {DRIVER_ZONE_SECTIONS.map((section) => (
                    <DriverZoneSection
                        key={section.kind}
                        section={section}
                        posts={getDriverZoneSectionPosts(
                            posts.items,
                            section.kind,
                        )}
                    />
                ))}
            </div>
        </div>
    );
}
