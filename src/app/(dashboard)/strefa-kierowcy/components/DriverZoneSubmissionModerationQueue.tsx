import type { DriverZoneModerationSubmission } from '../lib/schemas';

import { SubmissionModerationCard } from './submission-moderation/SubmissionModerationCard';
import { SubmissionModerationEmptyState } from './submission-moderation/SubmissionModerationEmptyState';

interface DriverZoneSubmissionModerationQueueProps {
    posts: DriverZoneModerationSubmission[];
}

export const DriverZoneSubmissionModerationQueue = ({
    posts,
}: DriverZoneSubmissionModerationQueueProps) => {
    if (posts.length === 0) {
        return <SubmissionModerationEmptyState />;
    }

    return (
        <div className="space-y-4">
            {posts.map((post) => (
                <SubmissionModerationCard key={post.uuid} post={post} />
            ))}
        </div>
    );
};
