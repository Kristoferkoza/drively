import { Badge } from '@/components/ui/badge';

import type { DriverZoneModerationSubmission } from '../../lib/schemas';
import { getDriverZoneKindBadgeVariant } from '../../lib/utils';
import { getMySubmissionStatusBadgeVariant } from './mySubmissionHelpers';

interface MySubmissionBadgesProps {
    submission: DriverZoneModerationSubmission;
}

export const MySubmissionBadges = ({
    submission,
}: MySubmissionBadgesProps) => (
    <div className="flex flex-wrap items-center gap-2">
        <Badge variant={getDriverZoneKindBadgeVariant(submission.kind)}>
            {submission.kindLabel}
        </Badge>
        <Badge variant={getMySubmissionStatusBadgeVariant(submission.status)}>
            {submission.statusLabel}
        </Badge>
        {submission.licenseCategory && (
            <Badge variant="secondary">Kat. {submission.licenseCategory}</Badge>
        )}
        {submission.tags.slice(0, 3).map((tag) => (
            <Badge key={tag.value}>{tag.label}</Badge>
        ))}
    </div>
);
