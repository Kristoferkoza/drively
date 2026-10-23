import { Badge } from '@/components/ui/badge';

import type { DriverZonePost } from '../../lib/schemas';
import { getDriverZoneSectionByKind } from '../../lib/utils';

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

        <Badge variant={getDriverZoneSectionByKind(post.kind).badgeVariant}>
            {post.kindLabel}
        </Badge>

        {post.authorVerificationStatusLabel && (
            <Badge variant="success">
                {post.authorVerificationStatusLabel}
            </Badge>
        )}

        {post.licenseCategory && (
            <Badge variant="default">Kat. {post.licenseCategory}</Badge>
        )}

        {post.legalScopeLabel && (
            <Badge variant="default">{post.legalScopeLabel}</Badge>
        )}

        {post.legalImpactLevelLabel && (
            <Badge variant="default">{post.legalImpactLevelLabel}</Badge>
        )}

        {post.materialTypeLabel && (
            <Badge variant="default">{post.materialTypeLabel}</Badge>
        )}

        {post.learningCategoryLabel && (
            <Badge variant="default">{post.learningCategoryLabel}</Badge>
        )}

        {post.courseStageLabel && (
            <Badge variant="default">{post.courseStageLabel}</Badge>
        )}

        {post.materialDifficultyLevelLabel && (
            <Badge variant="default">{post.materialDifficultyLevelLabel}</Badge>
        )}

        {post.materialDurationRangeLabel && (
            <Badge variant="default">{post.materialDurationRangeLabel}</Badge>
        )}

        {post.city && <Badge>{post.city}</Badge>}

        {post.tags.map((tag) => (
            <Badge key={tag.value} variant="default">
                {tag.label}
            </Badge>
        ))}
    </div>
);
