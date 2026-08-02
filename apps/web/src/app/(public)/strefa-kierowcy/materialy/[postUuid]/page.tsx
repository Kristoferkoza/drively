import type { Metadata } from 'next';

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
