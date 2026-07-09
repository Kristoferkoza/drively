import type { DriverZoneModerationPost } from '../lib/schemas';
import { ReportModerationEmptyState } from './report-moderation/ReportModerationEmptyState';
import { ReportModerationPostCard } from './report-moderation/ReportModerationPostCard';

interface DriverZoneModerationQueueProps {
    posts: DriverZoneModerationPost[];
}

export const DriverZoneModerationQueue = ({
    posts,
}: DriverZoneModerationQueueProps) => {
    if (posts.length === 0) {
        return <ReportModerationEmptyState />;
    }

    return (
        <div className="space-y-4">
            {posts.map((post) => (
                <ReportModerationPostCard key={post.uuid} post={post} />
            ))}
        </div>
    );
};
