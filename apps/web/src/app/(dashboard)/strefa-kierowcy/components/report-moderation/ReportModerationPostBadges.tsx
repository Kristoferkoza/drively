import { Badge } from '@/components/ui/badge';

import { formatCountPl } from '@/utils/pluralizePl';

import type { DriverZoneModerationPost } from '../../lib/schemas';
import { getDriverZoneKindBadgeVariant } from '../../lib/utils';
import { getReportModerationStatusBadgeVariant } from './reportModerationHelpers';

interface ReportModerationPostBadgesProps {
    post: DriverZoneModerationPost;
}

export const ReportModerationPostBadges = ({
    post,
}: ReportModerationPostBadgesProps) => (
    <div className="flex flex-wrap items-center gap-2">
        <Badge variant={getDriverZoneKindBadgeVariant(post.kind)}>
            {post.kindLabel}
        </Badge>
        <Badge variant={getReportModerationStatusBadgeVariant(post.status)}>
            {post.statusLabel}
        </Badge>
        <Badge variant="warning">
            {formatCountPl(post.reportCount, {
                one: 'zgłoszenie',
                few: 'zgłoszenia',
                many: 'zgłoszeń',
            })}
        </Badge>
        {post.licenseCategory && (
            <Badge variant="secondary">Kat. {post.licenseCategory}</Badge>
        )}
        {post.city && <Badge>{post.city}</Badge>}
    </div>
);
