import type { Metadata } from 'next';

import { driverZoneRoutes } from '@/lib/routes';
import { publicPageMetadata } from '@/lib/seo/metadata';

import { PublicDriverZonePostDetailsPage } from '../../components/PublicDriverZonePostDetailsPage';
import { getPublicDriverZonePost } from '../../lib/api';

interface MaterialPageProps {
    params: Promise<{ postUuid: string }>;
}

export async function generateMetadata({
    params,
}: MaterialPageProps): Promise<Metadata> {
    const { postUuid } = await params;
    const post = await getPublicDriverZonePost(postUuid);
    if (!post) return {};

    return publicPageMetadata({
        title: post.title,
        description: post.excerpt,
        canonical: driverZoneRoutes.educationalMaterialDetails.format({
            postUuid,
        }),
    });
}

const PublicDriverZoneMaterialDetailsPage = async ({
    params,
}: MaterialPageProps) => {
    const { postUuid } = await params;

    return (
        <PublicDriverZonePostDetailsPage
            kind="EDUCATIONAL_MATERIAL"
            postUuid={postUuid}
        />
    );
};

export default PublicDriverZoneMaterialDetailsPage;
