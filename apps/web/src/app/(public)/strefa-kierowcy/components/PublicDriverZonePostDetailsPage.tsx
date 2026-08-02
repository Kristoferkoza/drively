import { notFound } from 'next/navigation';

import { DriverZonePostDetails } from '@/app/(dashboard)/strefa-kierowcy/components/DriverZonePostDetails';
import type { DriverZonePostKind } from '@/app/(dashboard)/strefa-kierowcy/lib/schemas';
import { getDriverZoneSectionByKind } from '@/app/(dashboard)/strefa-kierowcy/lib/utils';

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
 * Saving, rating and reporting are gone here, and the source link stays: the
 * first three need somebody to belong to, and the last one is the article
 * telling the reader where it got this from. An article whose source answers
 * "sign in first" is not a published article.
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

            <DriverZonePostDetails post={post} showPersonalActions={false} />
        </div>
    );
};
