import {
    AlertTriangle,
    CalendarClock,
    CalendarDays,
    CircleDollarSign,
    Eye,
    FileCheck2,
    Gauge,
    Globe2,
    MapPin,
    Star,
    TimerReset,
    UserRound,
} from 'lucide-react';

import { formatDate } from '@/lib/formatters/date';
import { formatCountPl } from '@/utils/pluralizePl';

import type { DriverZonePost } from '../../lib/schemas';
import { getDriverZoneMaterialPriceSummary } from '../../lib/utils';
import { DriverZoneDetailInfoItem } from './DriverZoneDetailInfoItem';

interface DriverZonePostMetaGridProps {
    post: DriverZonePost;
}

export const DriverZonePostMetaGrid = ({
    post,
}: DriverZonePostMetaGridProps) => {
    const displayAuthor = post.organizationName || post.authorName;
    const ratingSummary =
        post.ratingCount > 0
            ? `Ocena ${post.ratingAverage.toFixed(1)} (${post.ratingCount})`
            : 'Brak ocen';
    const priceSummary = getDriverZoneMaterialPriceSummary(post);

    return (
        <div className="text-muted-foreground grid gap-3 text-sm sm:grid-cols-2 xl:grid-cols-3">
            <DriverZoneDetailInfoItem icon={UserRound}>
                {displayAuthor}
            </DriverZoneDetailInfoItem>

            <DriverZoneDetailInfoItem icon={CalendarDays}>
                {formatDate(post.publishedAt, { long: true })}
            </DriverZoneDetailInfoItem>

            {post.contentFreshnessStatus !== 'CURRENT' &&
                post.contentFreshnessStatusLabel && (
                    <DriverZoneDetailInfoItem icon={AlertTriangle}>
                        {post.contentFreshnessStatusLabel}
                    </DriverZoneDetailInfoItem>
                )}

            <DriverZoneDetailInfoItem icon={Eye}>
                {formatCountPl(post.viewCount, {
                    one: 'wyświetlenie',
                    few: 'wyświetlenia',
                    many: 'wyświetleń',
                })}
            </DriverZoneDetailInfoItem>

            {post.city && (
                <DriverZoneDetailInfoItem icon={MapPin}>
                    {post.city}
                </DriverZoneDetailInfoItem>
            )}

            {post.kind === 'LEGAL_UPDATE' && post.legalScopeLabel && (
                <DriverZoneDetailInfoItem icon={Globe2}>
                    {post.legalScopeLabel}
                </DriverZoneDetailInfoItem>
            )}

            {post.kind === 'LEGAL_UPDATE' && post.legalImpactLevelLabel && (
                <DriverZoneDetailInfoItem icon={AlertTriangle}>
                    {post.legalImpactLevelLabel}
                </DriverZoneDetailInfoItem>
            )}

            {post.kind === 'LEGAL_UPDATE' && post.effectiveFrom && (
                <DriverZoneDetailInfoItem icon={CalendarClock}>
                    Obowiązuje od {formatDate(post.effectiveFrom)}
                </DriverZoneDetailInfoItem>
            )}

            {post.kind === 'LEGAL_UPDATE' && (
                <DriverZoneDetailInfoItem icon={FileCheck2}>
                    Aktualizacja {formatDate(post.updatedAt)}
                </DriverZoneDetailInfoItem>
            )}

            {post.kind === 'EDUCATIONAL_MATERIAL' && (
                <DriverZoneDetailInfoItem icon={Star}>
                    {ratingSummary}
                </DriverZoneDetailInfoItem>
            )}

            {post.kind === 'EDUCATIONAL_MATERIAL' &&
                post.materialDifficultyLevelLabel && (
                    <DriverZoneDetailInfoItem icon={Gauge}>
                        {post.materialDifficultyLevelLabel}
                    </DriverZoneDetailInfoItem>
                )}

            {post.kind === 'EDUCATIONAL_MATERIAL' &&
                post.estimatedLearningMinutes && (
                    <DriverZoneDetailInfoItem icon={TimerReset}>
                        {post.estimatedLearningMinutes} min
                    </DriverZoneDetailInfoItem>
                )}

            {post.kind === 'EDUCATIONAL_MATERIAL' && priceSummary && (
                <DriverZoneDetailInfoItem icon={CircleDollarSign}>
                    {priceSummary}
                </DriverZoneDetailInfoItem>
            )}
        </div>
    );
};
