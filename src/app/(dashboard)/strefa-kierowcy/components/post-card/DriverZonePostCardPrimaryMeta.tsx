import { BadgeCheck, CalendarClock, MapPin, UserRound } from 'lucide-react';

import type { DriverZonePost } from '../../lib/schemas';
import { DriverZonePostCardMetaItem } from './DriverZonePostCardMetaItem';

interface DriverZonePostCardPrimaryMetaProps {
    post: DriverZonePost;
}

export const DriverZonePostCardPrimaryMeta = ({
    post,
}: DriverZonePostCardPrimaryMetaProps) => (
    <>
        <DriverZonePostCardMetaItem icon={UserRound}>
            {post.organizationName || post.authorName}
        </DriverZonePostCardMetaItem>

        {post.authorVerificationStatusLabel && (
            <DriverZonePostCardMetaItem icon={BadgeCheck}>
                {post.authorVerificationStatusLabel}
            </DriverZonePostCardMetaItem>
        )}

        {post.contentFreshnessStatus !== 'CURRENT' &&
            post.contentFreshnessStatusLabel && (
                <DriverZonePostCardMetaItem icon={CalendarClock}>
                    {post.contentFreshnessStatusLabel}
                </DriverZonePostCardMetaItem>
            )}

        {post.kind === 'JOB_OFFER' && post.employerVerificationStatusLabel && (
            <DriverZonePostCardMetaItem icon={BadgeCheck}>
                {post.employerVerificationStatusLabel}
            </DriverZonePostCardMetaItem>
        )}

        {post.city && (
            <DriverZonePostCardMetaItem icon={MapPin}>
                {post.city}
            </DriverZonePostCardMetaItem>
        )}
    </>
);
