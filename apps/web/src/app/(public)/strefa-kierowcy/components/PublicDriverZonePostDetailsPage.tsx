import { notFound } from 'next/navigation';

import { DriverZonePostDetails } from '@/app/(dashboard)/strefa-kierowcy/components/DriverZonePostDetails';
import { getDriverZonePost } from '@/app/(dashboard)/strefa-kierowcy/lib/api';
import type { DriverZonePostKind } from '@/app/(dashboard)/strefa-kierowcy/lib/schemas';
import {
    getDriverZonePostDetailsHref,
    getDriverZoneSectionByKind,
} from '@/app/(dashboard)/strefa-kierowcy/lib/utils';
import { getCurrentUserOptional } from '@/server/auth/user';

import { getPublicDriverZonePost } from '../lib/api';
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
    // `publicQuery` never sends cookies, which is what keeps the guest read ISR
    // cacheable, so a signed-in reader read through it always looks like a guest.
    const viewer = await getCurrentUserOptional();
    const post = viewer
        ? await getDriverZonePost(postUuid)
        : await getPublicDriverZonePost(postUuid);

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
                detailsHref={getDriverZonePostDetailsHref(post)}
            />
        </div>
    );
};
