import { Badge } from '@/components/ui/badge';

import type { DriverZonePost } from '../../lib/schemas';
import { getDriverZoneKindBadgeVariant } from '../../lib/utils';

interface DriverZonePostBadgesProps {
    post: DriverZonePost;
}

export const DriverZonePostBadges = ({ post }: DriverZonePostBadgesProps) => (
    <div className="flex flex-wrap items-center gap-2">
        {post.isLegalAlert && <Badge variant="warning">Alert</Badge>}

        {post.isFeatured && <Badge>Polecane</Badge>}

        {post.contentFreshnessStatus !== 'CURRENT' && (
            <Badge variant="warning">{post.contentFreshnessStatusLabel}</Badge>
        )}

        {post.commercialLabelLabel && (
            <Badge variant="pending">{post.commercialLabelLabel}</Badge>
        )}

        <Badge variant={getDriverZoneKindBadgeVariant(post.kind)}>
            {post.kindLabel}
        </Badge>

        {post.authorVerificationStatusLabel && (
            <Badge variant="success">
                {post.authorVerificationStatusLabel}
            </Badge>
        )}

        {post.kind === 'JOB_OFFER' && post.employerVerificationStatusLabel && (
            <Badge variant="success">
                {post.employerVerificationStatusLabel}
            </Badge>
        )}

        {post.licenseCategory && (
            <Badge variant="secondary">Kat. {post.licenseCategory}</Badge>
        )}

        {post.legalScopeLabel && (
            <Badge variant="secondary">{post.legalScopeLabel}</Badge>
        )}

        {post.legalImpactLevelLabel && (
            <Badge variant="secondary">{post.legalImpactLevelLabel}</Badge>
        )}

        {post.materialTypeLabel && (
            <Badge variant="secondary">{post.materialTypeLabel}</Badge>
        )}

        {post.learningCategoryLabel && (
            <Badge variant="secondary">{post.learningCategoryLabel}</Badge>
        )}

        {post.courseStageLabel && (
            <Badge variant="secondary">{post.courseStageLabel}</Badge>
        )}

        {post.materialDifficultyLevelLabel && (
            <Badge variant="secondary">
                {post.materialDifficultyLevelLabel}
            </Badge>
        )}

        {post.materialDurationRangeLabel && (
            <Badge variant="secondary">{post.materialDurationRangeLabel}</Badge>
        )}

        {post.kind === 'JOB_OFFER' && post.jobContractTypeLabel && (
            <Badge variant="secondary">{post.jobContractTypeLabel}</Badge>
        )}

        {post.city && <Badge>{post.city}</Badge>}

        {post.tags.map((tag) => (
            <Badge key={tag.value} variant="secondary">
                {tag.label}
            </Badge>
        ))}
    </div>
);
