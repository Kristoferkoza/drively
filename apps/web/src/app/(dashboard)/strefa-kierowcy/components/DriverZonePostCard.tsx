import { BgIcon } from '@/components/BgIcon';
import { Heading } from '@/components/Heading';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

import type { DriverZonePost } from '../lib/schemas';
import { getDriverZoneSectionByKind } from '../lib/utils';
import { DriverZonePostCardActions } from './post-card/DriverZonePostCardActions';
import { DriverZonePostCardBadges } from './post-card/DriverZonePostCardBadges';
import { DriverZonePostCardMetaList } from './post-card/DriverZonePostCardMetaList';

interface DriverZonePostCardProps {
    post: DriverZonePost;
}

export const DriverZonePostCard = ({ post }: DriverZonePostCardProps) => {
    const section = getDriverZoneSectionByKind(post.kind);
    const Icon = section.icon;
    const detailsHref = section.detailsHref(post.uuid);

    return (
        <Card className="h-full">
            <CardHeader className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                    <BgIcon icon={Icon} color="gray" />
                    <DriverZonePostCardBadges post={post} />
                </div>

                <div className="space-y-2">
                    <Heading level={3} size="md" className="text-balance">
                        {post.title}
                    </Heading>
                    <p className="text-muted-foreground line-clamp-3 text-sm">
                        {post.excerpt}
                    </p>
                </div>
            </CardHeader>

            <CardContent className="space-y-4">
                <DriverZonePostCardMetaList post={post} />
                <DriverZonePostCardActions
                    post={post}
                    detailsHref={detailsHref}
                />
            </CardContent>
        </Card>
    );
};
