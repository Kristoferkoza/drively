import type { DriverZonePost } from '../../lib/schemas';
import { DriverZonePostResourceActions } from './DriverZonePostResourceActions';
import { DriverZonePostResourceSummary } from './DriverZonePostResourceSummary';

interface DriverZonePostResourceBoxProps {
    post: DriverZonePost;
    detailsHref: string;
}

export const DriverZonePostResourceBox = ({
    post,
    detailsHref,
}: DriverZonePostResourceBoxProps) => {
    return (
        <div className="bg-muted/40 min-w-0 space-y-4 rounded-md border p-4">
            <DriverZonePostResourceSummary post={post} />
            <DriverZonePostResourceActions
                post={post}
                detailsHref={detailsHref}
            />
        </div>
    );
};
