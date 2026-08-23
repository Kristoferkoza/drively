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

/**
 * One driver zone article, read start to finish without an account
 * (L26-DZ-04 slice 2/3).
 *
 * A guest reads the whole article and sees where saving and buying live: the
 * actions now invite them to sign in and come back here, instead of vanishing.
 * That gap was the reason no material could be saved from anywhere, and no
 * paid material could be bought at all.
 */
export const PublicDriverZonePostDetailsPage = async ({
    kind,
    postUuid,
}: PublicDriverZonePostDetailsPageProps) => {
    const section = getDriverZoneSectionByKind(kind);
    // QA-DESIGN-050: a signed-in reader gets the personal save/complete
    // state on the same request that reads the article. `publicQuery` never
    // sends cookies (that is what keeps the guest read ISR-cacheable), so a
    // reader read through it any other way always looks like a guest.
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
