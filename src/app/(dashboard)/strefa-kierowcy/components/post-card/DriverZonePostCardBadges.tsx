import { Badge } from '@/components/ui/badge';

import type { DriverZonePost } from '../../lib/schemas';
import { getDriverZoneKindBadgeVariant } from '../../lib/utils';

interface DriverZonePostCardBadgesProps {
    post: DriverZonePost;
}

export const DriverZonePostCardBadges = ({
    post,
}: DriverZonePostCardBadgesProps) => (
    <div className="flex flex-wrap justify-end gap-2">
        {post.isLegalAlert && <Badge variant="warning">Alert</Badge>}
        {post.contentFreshnessStatus !== 'CURRENT' && (
            <Badge variant="warning">{post.contentFreshnessStatusLabel}</Badge>
        )}
        {post.isFeatured && <Badge>Polecane</Badge>}
        {post.commercialLabelLabel && (
            <Badge variant="pending">{post.commercialLabelLabel}</Badge>
        )}
        <Badge variant={getDriverZoneKindBadgeVariant(post.kind)}>
            {post.kindLabel}
        </Badge>
    </div>
);
