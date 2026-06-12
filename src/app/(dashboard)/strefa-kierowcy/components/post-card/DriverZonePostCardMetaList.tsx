import type { DriverZonePost } from '../../lib/schemas';
import { DriverZonePostCardEngagementMeta } from './DriverZonePostCardEngagementMeta';
import { DriverZonePostCardJobMeta } from './DriverZonePostCardJobMeta';
import { DriverZonePostCardLegalMeta } from './DriverZonePostCardLegalMeta';
import { DriverZonePostCardMaterialMeta } from './DriverZonePostCardMaterialMeta';
import { DriverZonePostCardPrimaryMeta } from './DriverZonePostCardPrimaryMeta';

interface DriverZonePostCardMetaListProps {
    post: DriverZonePost;
}

export const DriverZonePostCardMetaList = ({
    post,
}: DriverZonePostCardMetaListProps) => (
    <div className="text-muted-foreground space-y-2 text-sm">
        <DriverZonePostCardPrimaryMeta post={post} />
        <DriverZonePostCardLegalMeta post={post} />
        <DriverZonePostCardMaterialMeta post={post} />
        <DriverZonePostCardJobMeta post={post} />
        <DriverZonePostCardEngagementMeta post={post} />
    </div>
);
