import type { DriverZonePost } from '../../lib/schemas';
import { DriverZonePostCardJobMeta } from './DriverZonePostCardJobMeta';
import { DriverZonePostCardLegalMeta } from './DriverZonePostCardLegalMeta';
import { DriverZonePostCardMaterialMeta } from './DriverZonePostCardMaterialMeta';

interface DriverZonePostCardMetaListProps {
    post: DriverZonePost;
}

export const DriverZonePostCardMetaList = ({
    post,
}: DriverZonePostCardMetaListProps) => (
    <div className="text-muted-foreground space-y-2 text-sm">
        <DriverZonePostCardLegalMeta post={post} />
        <DriverZonePostCardMaterialMeta post={post} />
        <DriverZonePostCardJobMeta post={post} />
    </div>
);
