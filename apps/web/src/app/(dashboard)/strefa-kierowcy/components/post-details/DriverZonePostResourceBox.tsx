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
    const hasResourceBox = Boolean(
        post.kind === 'EDUCATIONAL_MATERIAL' ||
        post.kind === 'JOB_OFFER' ||
        post.kind === 'LEGAL_UPDATE' ||
        post.sourceLabel ||
        post.sourceUrl ||
        post.externalUrl ||
        post.purchaseUrl ||
        post.contactEmail ||
        post.contactPhone,
    );

    if (!hasResourceBox) return null;

    return (
        <div className="bg-muted/40 min-w-0 space-y-4 rounded-lg border p-4">
            <DriverZonePostResourceSummary post={post} />
            <DriverZonePostResourceActions
                post={post}
                showPersonalActions={showPersonalActions}
            />
        </div>
    );
};
