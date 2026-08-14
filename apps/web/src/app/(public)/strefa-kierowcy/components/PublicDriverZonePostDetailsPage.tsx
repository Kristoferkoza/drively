import { notFound } from 'next/navigation';

import { DriverZonePostDetails } from '@/app/(dashboard)/strefa-kierowcy/components/DriverZonePostDetails';
import type { DriverZonePostKind } from '@/app/(dashboard)/strefa-kierowcy/lib/schemas';
import {
    getDriverZonePostDetailsHref,
    getDriverZoneSectionByKind,
} from '@/app/(dashboard)/strefa-kierowcy/lib/utils';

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
    const post = await getPublicDriverZonePost(postUuid);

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
