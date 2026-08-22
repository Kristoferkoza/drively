import type { Metadata } from 'next';

import { driverZoneRoutes } from '@/lib/routes';
import { publicPageMetadata } from '@/lib/seo/metadata';

import { PublicDriverZonePostDetailsPage } from '../../components/PublicDriverZonePostDetailsPage';
import { getPublicDriverZonePost } from '../../lib/api';

interface LegalUpdatePageProps {
    params: Promise<{ postUuid: string }>;
}

export async function generateMetadata({
    params,
}: LegalUpdatePageProps): Promise<Metadata> {
    const { postUuid } = await params;
    const post = await getPublicDriverZonePost(postUuid);
    if (!post) return {};

    // The article's own title and lead, not a template. A public page that
    // announces itself as "Aktualność kierowcy" in every search result is a
    // page nobody clicks.
    return publicPageMetadata({
        title: post.title,
        description: post.excerpt,
        canonical: driverZoneRoutes.legalUpdateDetails.format({ postUuid }),
    });
}

const PublicDriverZoneLegalUpdateDetailsPage = async ({
    params,
}: LegalUpdatePageProps) => {
    const { postUuid } = await params;

    return (
        <PublicDriverZonePostDetailsPage
            kind="LEGAL_UPDATE"
            postUuid={postUuid}
        />
    );
};

export default PublicDriverZoneLegalUpdateDetailsPage;
