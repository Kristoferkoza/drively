import { Badge } from '@/components/ui/badge';

import type { DriverZonePost } from '../../lib/schemas';

interface DriverZonePostCardTagsProps {
    post: DriverZonePost;
}

export const DriverZonePostCardTags = ({
    post,
}: DriverZonePostCardTagsProps) => {
    const displayTags = post.tags.slice(0, 3);
    const hasTags =
        post.licenseCategory ||
        post.legalScopeLabel ||
        post.legalImpactLevelLabel ||
        post.contentFreshnessStatus !== 'CURRENT' ||
        post.materialTypeLabel ||
        post.learningCategoryLabel ||
        post.courseStageLabel ||
        post.materialDifficultyLevelLabel ||
        post.materialDurationRangeLabel ||
        (post.kind === 'JOB_OFFER' && post.employerVerificationStatusLabel) ||
        (post.kind === 'JOB_OFFER' && post.jobContractTypeLabel) ||
        displayTags.length > 0;

    if (!hasTags) {
        return null;
    }

    return (
        <div className="flex flex-wrap gap-2">
            {post.licenseCategory && (
                <Badge variant="secondary">Kat. {post.licenseCategory}</Badge>
            )}

            {post.legalScopeLabel && (
                <Badge variant="secondary">{post.legalScopeLabel}</Badge>
            )}

            {post.legalImpactLevelLabel && (
                <Badge variant="secondary">{post.legalImpactLevelLabel}</Badge>
            )}

            {post.contentFreshnessStatus !== 'CURRENT' && (
                <Badge variant="secondary">
                    {post.contentFreshnessStatusLabel}
                </Badge>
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
                <Badge variant="secondary">
                    {post.materialDurationRangeLabel}
                </Badge>
            )}

            {post.kind === 'JOB_OFFER' &&
                post.employerVerificationStatusLabel && (
                    <Badge variant="secondary">
                        {post.employerVerificationStatusLabel}
                    </Badge>
                )}

            {post.kind === 'JOB_OFFER' && post.jobContractTypeLabel && (
                <Badge variant="secondary">{post.jobContractTypeLabel}</Badge>
            )}

            {displayTags.map((tag) => (
                <Badge key={tag.value} variant="secondary">
                    {tag.label}
                </Badge>
            ))}
        </div>
    );
};
