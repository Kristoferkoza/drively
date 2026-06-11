import { BgIcon } from '@/components/BgIcon';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

import type { DriverZonePost } from '../lib/schemas';
import {
    getDriverZoneKindIcon,
    getDriverZonePostDetailsHref,
} from '../lib/utils';
import { DriverZonePostCardActions } from './post-card/DriverZonePostCardActions';
import { DriverZonePostCardBadges } from './post-card/DriverZonePostCardBadges';
import { DriverZonePostCardMetaList } from './post-card/DriverZonePostCardMetaList';
import { DriverZonePostCardTags } from './post-card/DriverZonePostCardTags';

interface DriverZonePostCardProps {
    post: DriverZonePost;
}

export const DriverZonePostCard = ({ post }: DriverZonePostCardProps) => {
    const Icon = getDriverZoneKindIcon(post.kind);
    const detailsHref = getDriverZonePostDetailsHref(post);

    return (
        <Card className="h-full">
            <CardHeader className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                    <BgIcon icon={Icon} color="gray" />
                    <DriverZonePostCardBadges post={post} />
                </div>

                <div className="space-y-2">
                    <h3 className="text-lg font-bold text-balance">
                        {post.title}
                    </h3>
                    <p className="text-muted-foreground line-clamp-3 text-sm">
                        {post.excerpt}
                    </p>
                </div>

                <DriverZonePostCardTags post={post} />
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
