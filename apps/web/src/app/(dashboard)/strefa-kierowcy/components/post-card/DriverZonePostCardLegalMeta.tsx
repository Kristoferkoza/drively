import {
    AlertTriangle,
    CalendarClock,
    CalendarDays,
    Globe2,
} from 'lucide-react';

import { formatDate } from '@/lib/formatters/date';

import type { DriverZonePost } from '../../lib/schemas';
import { DriverZonePostCardMetaItem } from './DriverZonePostCardMetaItem';

interface DriverZonePostCardLegalMetaProps {
    post: DriverZonePost;
}

export const DriverZonePostCardLegalMeta = ({
    post,
}: DriverZonePostCardLegalMetaProps) => {
    if (post.kind !== 'LEGAL_UPDATE') return null;

    return (
        <>
            {post.legalScopeLabel && (
                <DriverZonePostCardMetaItem icon={Globe2}>
                    {post.legalScopeLabel}
                </DriverZonePostCardMetaItem>
            )}

            {post.legalImpactLevelLabel && (
                <DriverZonePostCardMetaItem icon={AlertTriangle}>
                    {post.legalImpactLevelLabel}
                </DriverZonePostCardMetaItem>
            )}

            {post.effectiveFrom && (
                <DriverZonePostCardMetaItem icon={CalendarClock}>
                    Obowiązuje od {formatDate(post.effectiveFrom)}
                </DriverZonePostCardMetaItem>
            )}

            <DriverZonePostCardMetaItem icon={CalendarDays}>
                {formatDate(post.publishedAt, { long: true })}
            </DriverZonePostCardMetaItem>
        </>
    );
};
