import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';

import type { DriverZonePost } from '../lib/schemas';
import { ContentFreshnessNotice } from './post-details/ContentFreshnessNotice';
import { DriverZonePostBadges } from './post-details/DriverZonePostBadges';
import { DriverZonePostMetaGrid } from './post-details/DriverZonePostMetaGrid';
import { DriverZonePostResourceBox } from './post-details/DriverZonePostResourceBox';
import { EducationalMaterialStructuredDetails } from './post-details/EducationalMaterialStructuredDetails';
import { LegalUpdateStructuredDetails } from './post-details/LegalUpdateStructuredDetails';
import { getTextParagraphs } from './post-details/helpers';

interface DriverZonePostDetailsProps {
    post: DriverZonePost;
    /** The address of this very page, used to come back after signing in. */
    detailsHref: string;
}

export const DriverZonePostDetails = ({
    post,
    detailsHref,
}: DriverZonePostDetailsProps) => {
    const paragraphs = getTextParagraphs(post.content);

    return (
        <Card>
            <CardHeader className="space-y-4">
                <DriverZonePostBadges post={post} />

                <p className="text-muted-foreground max-w-3xl text-sm text-balance">
                    {post.excerpt}
                </p>
            </CardHeader>

            <CardContent className="space-y-6">
                <DriverZonePostMetaGrid post={post} />

                <Separator />

                <ContentFreshnessNotice post={post} />

                <div className="space-y-4 text-sm leading-7 md:text-base">
                    {paragraphs.map((paragraph) => (
                        <p key={paragraph}>{paragraph}</p>
                    ))}
                </div>

                <EducationalMaterialStructuredDetails post={post} />

                <LegalUpdateStructuredDetails post={post} />

                <DriverZonePostResourceBox
                    post={post}
                    detailsHref={detailsHref}
                />
            </CardContent>
        </Card>
    );
};
