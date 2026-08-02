import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';

import type { DriverZonePost } from '../lib/schemas';
import { MaterialRatingControl } from './MaterialRatingControl';
import { ContentFreshnessNotice } from './post-details/ContentFreshnessNotice';
import { DriverZonePostBadges } from './post-details/DriverZonePostBadges';
import { DriverZonePostMetaGrid } from './post-details/DriverZonePostMetaGrid';
import { DriverZonePostResourceBox } from './post-details/DriverZonePostResourceBox';
import { EducationalMaterialStructuredDetails } from './post-details/EducationalMaterialStructuredDetails';
import { JobOfferStructuredDetails } from './post-details/JobOfferStructuredDetails';
import { LegalUpdateStructuredDetails } from './post-details/LegalUpdateStructuredDetails';
import { getTextParagraphs } from './post-details/helpers';

interface DriverZonePostDetailsProps {
    post: DriverZonePost;
    showPersonalActions?: boolean;
}

export const DriverZonePostDetails = ({
    post,
    showPersonalActions = true,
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

                <JobOfferStructuredDetails post={post} />

                <LegalUpdateStructuredDetails post={post} />

                {showPersonalActions &&
                    post.kind === 'EDUCATIONAL_MATERIAL' && (
                        <MaterialRatingControl
                            postUuid={post.uuid}
                            myRating={post.myRating}
                        />
                    )}

                <DriverZonePostResourceBox
                    post={post}
                    showPersonalActions={showPersonalActions}
                />
            </CardContent>
        </Card>
    );
};
