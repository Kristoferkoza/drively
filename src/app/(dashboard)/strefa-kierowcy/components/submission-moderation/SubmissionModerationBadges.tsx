import { Badge } from '@/components/ui/badge';

import type { DriverZoneModerationSubmission } from '../../lib/schemas';
import { getDriverZoneKindBadgeVariant } from '../../lib/utils';

import { getSubmissionStatusBadgeVariant } from './helpers';

interface SubmissionModerationBadgesProps {
    post: DriverZoneModerationSubmission;
}

export const SubmissionModerationBadges = ({
    post,
}: SubmissionModerationBadgesProps) => (
    <div className="flex flex-wrap items-center gap-2">
        <Badge variant={getDriverZoneKindBadgeVariant(post.kind)}>
            {post.kindLabel}
        </Badge>
        <Badge variant={getSubmissionStatusBadgeVariant(post.status)}>
            {post.statusLabel}
        </Badge>
        {post.licenseCategory && (
            <Badge variant="secondary">Kat. {post.licenseCategory}</Badge>
        )}
        {post.contentFreshnessStatus !== 'CURRENT' && (
            <Badge variant="warning">{post.contentFreshnessStatusLabel}</Badge>
        )}
        {post.materialTypeLabel && (
            <Badge variant="secondary">{post.materialTypeLabel}</Badge>
        )}
        {post.materialDifficultyLevelLabel && (
            <Badge variant="secondary">
                {post.materialDifficultyLevelLabel}
            </Badge>
        )}
        {post.materialDurationRangeLabel && (
            <Badge variant="secondary">{post.materialDurationRangeLabel}</Badge>
        )}
        {post.commercialLabelLabel && (
            <Badge variant="pending">{post.commercialLabelLabel}</Badge>
        )}
        {post.employerVerificationStatusLabel && (
            <Badge variant="pending">
                {post.employerVerificationStatusLabel}
            </Badge>
        )}
        {post.jobContractTypeLabel && (
            <Badge variant="secondary">{post.jobContractTypeLabel}</Badge>
        )}
        {post.city && <Badge>{post.city}</Badge>}
        {post.tags.map((tag) => (
            <Badge key={tag.value}>{tag.label}</Badge>
        ))}
    </div>
);
