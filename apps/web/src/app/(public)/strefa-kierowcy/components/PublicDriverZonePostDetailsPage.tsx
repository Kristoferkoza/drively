import { notFound } from 'next/navigation';

import { DriverZonePostDetails } from '@/app/(dashboard)/strefa-kierowcy/components/DriverZonePostDetails';
import type { DriverZonePostKind } from '@/app/(dashboard)/strefa-kierowcy/lib/schemas';
import { getDriverZoneSectionByKind } from '@/app/(dashboard)/strefa-kierowcy/lib/utils';

import { getDriverZonePostForReader } from '../lib/reader-posts';
import { PublicGuideHeader } from './PublicGuideHeader';

interface PublicDriverZonePostDetailsPageProps {
    kind: DriverZonePostKind;
    postUuid: string;
}

// A guest reads the whole article and sees where saving and buying live: the
// actions invite them to sign in and come back here instead of vanishing.
export const PublicDriverZonePostDetailsPage = async ({
    kind,
    postUuid,
}: PublicDriverZonePostDetailsPageProps) => {
    const section = getDriverZoneSectionByKind(kind);
    const post = await getDriverZonePostForReader(postUuid);

    if (!post || post.kind !== kind) notFound();

    return (
        <div className="space-y-6">
            <PublicGuideHeader
                title={post.title}
                description={section.title}
                action={{ href: section.href, label: section.title }}
            />

            <DriverZonePostDetails
                post={post}
                detailsHref={section.detailsHref(post.uuid)}
            />
        </div>
    );
};
