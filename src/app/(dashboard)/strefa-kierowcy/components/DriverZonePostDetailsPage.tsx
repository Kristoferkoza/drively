import { notFound } from 'next/navigation';

import { DashboardHeader } from '@/components/DashboardHeader';

import { getDriverZonePost } from '../lib/api';
import type { DriverZonePostKind } from '../lib/schemas';
import { getDriverZoneSectionByKind } from '../lib/utils';
import { DriverZonePostDetails } from './DriverZonePostDetails';

interface DriverZonePostDetailsPageProps {
    kind: DriverZonePostKind;
    postUuid: string;
}

export const DriverZonePostDetailsPage = async ({
    kind,
    postUuid,
}: DriverZonePostDetailsPageProps) => {
    const section = getDriverZoneSectionByKind(kind);
    const post = await getDriverZonePost(postUuid);

    if (!post || post.kind !== kind) notFound();

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={section.icon}
                title={post.title}
                description={section.title}
                iconColor={section.color}
                backLinkHref={section.href}
                backLinkText={`Wróć do: ${section.title}`}
            />

            <DriverZonePostDetails post={post} />
        </div>
    );
};
