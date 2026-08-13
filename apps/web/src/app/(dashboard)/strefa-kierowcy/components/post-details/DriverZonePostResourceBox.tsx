import type { DriverZonePost } from '../../lib/schemas';
import { DriverZonePostResourceActions } from './DriverZonePostResourceActions';
import { DriverZonePostResourceSummary } from './DriverZonePostResourceSummary';

interface DriverZonePostResourceBoxProps {
    post: DriverZonePost;
    showPersonalActions?: boolean;
}

export const DriverZonePostResourceBox = ({
    post,
    showPersonalActions,
}: DriverZonePostResourceBoxProps) => {
    return (
        <div className="bg-muted/40 min-w-0 space-y-4 rounded-md border p-4">
            <DriverZonePostResourceSummary post={post} />
            <DriverZonePostResourceActions
                post={post}
                showPersonalActions={showPersonalActions}
            />
        </div>
    );
};
