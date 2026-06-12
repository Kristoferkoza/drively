import {
    BookOpenCheck,
    CircleDollarSign,
    Gauge,
    GraduationCap,
    Star,
    TimerReset,
} from 'lucide-react';

import type { DriverZonePost } from '../../lib/schemas';
import { getDriverZoneMaterialPriceSummary } from '../../lib/utils';
import { DriverZonePostCardMetaItem } from './DriverZonePostCardMetaItem';

interface DriverZonePostCardMaterialMetaProps {
    post: DriverZonePost;
}

export const DriverZonePostCardMaterialMeta = ({
    post,
}: DriverZonePostCardMaterialMetaProps) => {
    if (post.kind !== 'EDUCATIONAL_MATERIAL') return null;

    const priceSummary = getDriverZoneMaterialPriceSummary(post);
    const ratingLabel = `${post.ratingAverage.toFixed(1)} (${post.ratingCount})`;

    return (
        <>
            {post.materialTypeLabel && (
                <DriverZonePostCardMetaItem icon={BookOpenCheck}>
                    {post.materialTypeLabel}
                </DriverZonePostCardMetaItem>
            )}

            {post.courseStageLabel && (
                <DriverZonePostCardMetaItem icon={GraduationCap}>
                    {post.courseStageLabel}
                </DriverZonePostCardMetaItem>
            )}

            {post.materialDifficultyLevelLabel && (
                <DriverZonePostCardMetaItem icon={Gauge}>
                    {post.materialDifficultyLevelLabel}
                </DriverZonePostCardMetaItem>
            )}

            {post.estimatedLearningMinutes && (
                <DriverZonePostCardMetaItem icon={TimerReset}>
                    {post.estimatedLearningMinutes} min
                </DriverZonePostCardMetaItem>
            )}

            {priceSummary && (
                <DriverZonePostCardMetaItem icon={CircleDollarSign}>
                    {priceSummary}
                </DriverZonePostCardMetaItem>
            )}

            {post.ratingCount > 0 && (
                <DriverZonePostCardMetaItem icon={Star}>
                    Ocena {ratingLabel}
                </DriverZonePostCardMetaItem>
            )}
        </>
    );
};
