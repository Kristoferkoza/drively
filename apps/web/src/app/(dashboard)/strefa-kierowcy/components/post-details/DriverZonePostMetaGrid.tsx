import {
    AlertTriangle,
    BadgeCheck,
    Banknote,
    Briefcase,
    CalendarClock,
    CalendarDays,
    CircleDollarSign,
    Eye,
    FileCheck2,
    Gauge,
    Globe2,
    MapPin,
    Route,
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
    const jobOfferType = post.jobOfferTypeLabel || post.jobOfferType;
    const contractType = post.jobContractTypeLabel || post.jobContractType;
    const workMode = post.jobWorkModeLabel || post.jobWorkMode;
    const experienceLevel =
        post.jobExperienceLevelLabel || post.jobExperienceLevel;
    const workSummary = [
        contractType,
        workMode,
        post.jobWorkSystem,
        experienceLevel,
    ]
        .filter(Boolean)
        .join(' · ');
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

            {post.kind === 'JOB_OFFER' &&
                post.employerVerificationStatusLabel && (
                    <DriverZoneDetailInfoItem icon={BadgeCheck}>
                        {post.employerVerificationStatusLabel}
                    </DriverZoneDetailInfoItem>
                )}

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

            {post.kind === 'JOB_OFFER' && jobOfferType && (
                <DriverZoneDetailInfoItem icon={Briefcase}>
                    {jobOfferType}
                </DriverZoneDetailInfoItem>
            )}

            {post.kind === 'JOB_OFFER' && post.jobSalary && (
                <DriverZoneDetailInfoItem icon={Banknote}>
                    {post.jobSalary}
                </DriverZoneDetailInfoItem>
            )}

            {post.kind === 'JOB_OFFER' && workSummary && (
                <DriverZoneDetailInfoItem icon={Route}>
                    {workSummary}
                </DriverZoneDetailInfoItem>
            )}

            {post.kind === 'JOB_OFFER' && post.jobApplicationDeadline && (
                <DriverZoneDetailInfoItem icon={CalendarClock}>
                    Aplikuj do {formatDate(post.jobApplicationDeadline)}
                </DriverZoneDetailInfoItem>
            )}

            {post.kind === 'JOB_OFFER' && post.expiresAt && (
                <DriverZoneDetailInfoItem icon={CalendarClock}>
                    Ważna do {formatDate(post.expiresAt)}
                </DriverZoneDetailInfoItem>
            )}
        </div>
    );
};
