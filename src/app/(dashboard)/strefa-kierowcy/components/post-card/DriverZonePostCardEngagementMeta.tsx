import { CalendarDays, Eye } from 'lucide-react';

import { formatDate } from '@/lib/formatters/date';

import type { DriverZonePost } from '../../lib/schemas';
import { DriverZonePostCardMetaItem } from './DriverZonePostCardMetaItem';

interface DriverZonePostCardEngagementMetaProps {
    post: DriverZonePost;
}

export const DriverZonePostCardEngagementMeta = ({
    post,
}: DriverZonePostCardEngagementMetaProps) => (
    <>
        <DriverZonePostCardMetaItem icon={CalendarDays}>
            {formatDate(post.publishedAt, { long: true })}
        </DriverZonePostCardMetaItem>

        <DriverZonePostCardMetaItem icon={Eye}>
            {post.viewCount} wyświetleń
        </DriverZonePostCardMetaItem>
    </>
);
