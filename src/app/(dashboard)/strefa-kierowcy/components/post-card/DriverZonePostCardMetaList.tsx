import {
    AlertTriangle,
    BadgeCheck,
    Banknote,
    BookOpenCheck,
    Briefcase,
    CalendarClock,
    CalendarDays,
    CircleDollarSign,
    Eye,
    Gauge,
    Globe2,
    GraduationCap,
    MapPin,
    Route,
    Star,
    TimerReset,
    UserRound,
} from 'lucide-react';

import { formatDate } from '@/lib/formatters/date';

import type { DriverZonePost } from '../../lib/schemas';
import { getDriverZoneMaterialPriceSummary } from '../../lib/utils';
import { DriverZonePostCardMetaItem } from './DriverZonePostCardMetaItem';

interface DriverZonePostCardMetaListProps {
    post: DriverZonePost;
}

export const DriverZonePostCardMetaList = ({
    post,
}: DriverZonePostCardMetaListProps) => {
    const jobOfferType = post.jobOfferTypeLabel || post.jobOfferType;
    const contractType = post.jobContractTypeLabel || post.jobContractType;
    const workMode = post.jobWorkModeLabel || post.jobWorkMode;
    const experienceLevel =
        post.jobExperienceLevelLabel || post.jobExperienceLevel;
    const workSummary = [workMode, post.jobWorkSystem, experienceLevel]
        .filter(Boolean)
        .join(' · ');
    const ratingLabel = `${post.ratingAverage.toFixed(1)} (${post.ratingCount})`;
    const priceSummary = getDriverZoneMaterialPriceSummary(post);

    return (
        <div className="text-muted-foreground space-y-2 text-sm">
            <DriverZonePostCardMetaItem icon={UserRound}>
                {post.organizationName || post.authorName}
            </DriverZonePostCardMetaItem>

            {post.authorVerificationStatusLabel && (
                <DriverZonePostCardMetaItem icon={BadgeCheck}>
                    {post.authorVerificationStatusLabel}
                </DriverZonePostCardMetaItem>
            )}

            {post.contentFreshnessStatus !== 'CURRENT' &&
                post.contentFreshnessStatusLabel && (
                    <DriverZonePostCardMetaItem icon={CalendarClock}>
                        {post.contentFreshnessStatusLabel}
                    </DriverZonePostCardMetaItem>
                )}

            {post.kind === 'JOB_OFFER' &&
                post.employerVerificationStatusLabel && (
                    <DriverZonePostCardMetaItem icon={BadgeCheck}>
                        {post.employerVerificationStatusLabel}
                    </DriverZonePostCardMetaItem>
                )}

            {post.city && (
                <DriverZonePostCardMetaItem icon={MapPin}>
                    {post.city}
                </DriverZonePostCardMetaItem>
            )}

            {post.kind === 'LEGAL_UPDATE' && post.legalScopeLabel && (
                <DriverZonePostCardMetaItem icon={Globe2}>
                    {post.legalScopeLabel}
                </DriverZonePostCardMetaItem>
            )}

            {post.kind === 'LEGAL_UPDATE' && post.legalImpactLevelLabel && (
                <DriverZonePostCardMetaItem icon={AlertTriangle}>
                    {post.legalImpactLevelLabel}
                </DriverZonePostCardMetaItem>
            )}

            {post.kind === 'LEGAL_UPDATE' && post.isLegalAlert && (
                <DriverZonePostCardMetaItem icon={AlertTriangle}>
                    {post.legalAlertTitle || 'Ważny alert prawny'}
                </DriverZonePostCardMetaItem>
            )}

            {post.kind === 'LEGAL_UPDATE' && post.effectiveFrom && (
                <DriverZonePostCardMetaItem icon={CalendarClock}>
                    Obowiązuje od {formatDate(post.effectiveFrom)}
                </DriverZonePostCardMetaItem>
            )}

            {post.kind === 'EDUCATIONAL_MATERIAL' && post.materialTypeLabel && (
                <DriverZonePostCardMetaItem icon={BookOpenCheck}>
                    {post.materialTypeLabel}
                </DriverZonePostCardMetaItem>
            )}

            {post.kind === 'EDUCATIONAL_MATERIAL' && post.courseStageLabel && (
                <DriverZonePostCardMetaItem icon={GraduationCap}>
                    {post.courseStageLabel}
                </DriverZonePostCardMetaItem>
            )}

            {post.kind === 'EDUCATIONAL_MATERIAL' &&
                post.materialDifficultyLevelLabel && (
                    <DriverZonePostCardMetaItem icon={Gauge}>
                        {post.materialDifficultyLevelLabel}
                    </DriverZonePostCardMetaItem>
                )}

            {post.kind === 'EDUCATIONAL_MATERIAL' &&
                post.estimatedLearningMinutes && (
                    <DriverZonePostCardMetaItem icon={TimerReset}>
                        {post.estimatedLearningMinutes} min
                    </DriverZonePostCardMetaItem>
                )}

            {post.kind === 'EDUCATIONAL_MATERIAL' && priceSummary && (
                <DriverZonePostCardMetaItem icon={CircleDollarSign}>
                    {priceSummary}
                </DriverZonePostCardMetaItem>
            )}

            {post.kind === 'EDUCATIONAL_MATERIAL' && post.ratingCount > 0 && (
                <DriverZonePostCardMetaItem icon={Star}>
                    Ocena {ratingLabel}
                </DriverZonePostCardMetaItem>
            )}

            {post.kind === 'JOB_OFFER' && jobOfferType && (
                <DriverZonePostCardMetaItem icon={Briefcase}>
                    {jobOfferType}
                </DriverZonePostCardMetaItem>
            )}

            {post.kind === 'JOB_OFFER' && contractType && (
                <DriverZonePostCardMetaItem icon={Briefcase}>
                    {contractType}
                </DriverZonePostCardMetaItem>
            )}

            {post.kind === 'JOB_OFFER' && post.jobSalary && (
                <DriverZonePostCardMetaItem icon={Banknote}>
                    {post.jobSalary}
                </DriverZonePostCardMetaItem>
            )}

            {post.kind === 'JOB_OFFER' && workSummary && (
                <DriverZonePostCardMetaItem icon={Route}>
                    {workSummary}
                </DriverZonePostCardMetaItem>
            )}

            <DriverZonePostCardMetaItem icon={CalendarDays}>
                {formatDate(post.publishedAt, { long: true })}
            </DriverZonePostCardMetaItem>

            <DriverZonePostCardMetaItem icon={Eye}>
                {post.viewCount} wyświetleń
            </DriverZonePostCardMetaItem>

            {post.kind === 'JOB_OFFER' && post.jobApplicationDeadline && (
                <DriverZonePostCardMetaItem icon={CalendarClock}>
                    Aplikuj do {formatDate(post.jobApplicationDeadline)}
                </DriverZonePostCardMetaItem>
            )}

            {post.kind === 'JOB_OFFER' && post.expiresAt && (
                <DriverZonePostCardMetaItem icon={CalendarClock}>
                    Ważna do {formatDate(post.expiresAt)}
                </DriverZonePostCardMetaItem>
            )}
        </div>
    );
};
