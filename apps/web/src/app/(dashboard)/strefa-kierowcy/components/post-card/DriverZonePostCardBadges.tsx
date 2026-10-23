import { Badge } from '@/components/ui/badge';

import type { DriverZonePost } from '../../lib/schemas';
import { getDriverZoneSectionByKind } from '../../lib/utils';
import { getDriverZonePostCardStatusBadge } from './post-card-status-badge';

interface DriverZonePostCardBadgesProps {
    post: DriverZonePost;
}

export const DriverZonePostCardBadges = ({
    post,
}: DriverZonePostCardBadgesProps) => {
    const statusBadge = getDriverZonePostCardStatusBadge(post);

    return (
        <div className="flex flex-wrap justify-end gap-2">
            {post.commercialLabelLabel && (
                <Badge variant="pending">{post.commercialLabelLabel}</Badge>
            )}

            {statusBadge && (
                <Badge variant={statusBadge.variant}>{statusBadge.label}</Badge>
            )}

            <Badge variant={getDriverZoneSectionByKind(post.kind).badgeVariant}>
                {post.kindLabel}
            </Badge>
        </div>
    );
};
