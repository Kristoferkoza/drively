import Link from 'next/link';

import {
    AlertTriangle,
    ArrowRight,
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
    MousePointerClick,
    Route,
    Star,
    TimerReset,
    UserRound,
} from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

import { formatDate } from '@/lib/formatters/date';

import type { DriverZonePost } from '../lib/schemas';
import {
    getDriverZoneKindBadgeVariant,
    getDriverZoneKindIcon,
    getDriverZoneMaterialPriceSummary,
    getDriverZonePostDetailsHref,
} from '../lib/utils';
import { CompletedMaterialButton } from './CompletedMaterialButton';
import { SavedJobOfferButton } from './SavedJobOfferButton';
import { SavedMaterialButton } from './SavedMaterialButton';

interface DriverZonePostCardProps {
    post: DriverZonePost;
}

export const DriverZonePostCard = ({ post }: DriverZonePostCardProps) => {
    const Icon = getDriverZoneKindIcon(post.kind);
    const detailsHref = getDriverZonePostDetailsHref(post);
    const displayTags = post.tags.slice(0, 3);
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
        <Card className="h-full">
            <CardHeader className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                    <BgIcon icon={Icon} color="gray" />
                    <div className="flex flex-wrap justify-end gap-2">
                        {post.isLegalAlert && (
                            <Badge variant="warning">Alert</Badge>
                        )}
                        {post.contentFreshnessStatus !== 'CURRENT' && (
                            <Badge variant="warning">
                                {post.contentFreshnessStatusLabel}
                            </Badge>
                        )}
                        {post.isFeatured && <Badge>Polecane</Badge>}
                        {post.commercialLabelLabel && (
                            <Badge variant="pending">
                                {post.commercialLabelLabel}
                            </Badge>
                        )}
                        <Badge
                            variant={getDriverZoneKindBadgeVariant(post.kind)}
                        >
                            {post.kindLabel}
                        </Badge>
                    </div>
                </div>

                <div className="space-y-2">
                    <h3 className="text-lg font-bold text-balance">
                        {post.title}
                    </h3>
                    <p className="text-muted-foreground line-clamp-3 text-sm">
                        {post.excerpt}
                    </p>
                </div>

                {(post.licenseCategory ||
                    post.legalScopeLabel ||
                    post.legalImpactLevelLabel ||
                    post.contentFreshnessStatus !== 'CURRENT' ||
                    post.materialTypeLabel ||
                    post.learningCategoryLabel ||
                    post.courseStageLabel ||
                    post.materialDifficultyLevelLabel ||
                    post.materialDurationRangeLabel ||
                    post.employerVerificationStatusLabel ||
                    post.jobContractTypeLabel ||
                    displayTags.length > 0) && (
                    <div className="flex flex-wrap gap-2">
                        {post.licenseCategory && (
                            <Badge variant="secondary">
                                Kat. {post.licenseCategory}
                            </Badge>
                        )}

                        {post.legalScopeLabel && (
                            <Badge variant="secondary">
                                {post.legalScopeLabel}
                            </Badge>
                        )}

                        {post.legalImpactLevelLabel && (
                            <Badge variant="secondary">
                                {post.legalImpactLevelLabel}
                            </Badge>
                        )}

                        {post.contentFreshnessStatus !== 'CURRENT' && (
                            <Badge variant="secondary">
                                {post.contentFreshnessStatusLabel}
                            </Badge>
                        )}

                        {post.materialTypeLabel && (
                            <Badge variant="secondary">
                                {post.materialTypeLabel}
                            </Badge>
                        )}

                        {post.learningCategoryLabel && (
                            <Badge variant="secondary">
                                {post.learningCategoryLabel}
                            </Badge>
                        )}

                        {post.courseStageLabel && (
                            <Badge variant="secondary">
                                {post.courseStageLabel}
                            </Badge>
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

                        {post.kind === 'JOB_OFFER' &&
                            post.jobContractTypeLabel && (
                                <Badge variant="secondary">
                                    {post.jobContractTypeLabel}
                                </Badge>
                            )}

                        {displayTags.map((tag) => (
                            <Badge key={tag.value} variant="secondary">
                                {tag.label}
                            </Badge>
                        ))}
                    </div>
                )}
            </CardHeader>

            <CardContent className="space-y-4">
                <div className="text-muted-foreground space-y-2 text-sm">
                    <div className="flex items-center gap-2">
                        <UserRound
                            className="size-4 shrink-0"
                            aria-hidden="true"
                        />
                        <span>{post.organizationName || post.authorName}</span>
                    </div>

                    {post.authorVerificationStatusLabel && (
                        <div className="flex items-center gap-2">
                            <BadgeCheck
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            <span>{post.authorVerificationStatusLabel}</span>
                        </div>
                    )}

                    {post.contentFreshnessStatus !== 'CURRENT' &&
                        post.contentFreshnessStatusLabel && (
                            <div className="flex items-center gap-2">
                                <CalendarClock
                                    className="size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                <span>{post.contentFreshnessStatusLabel}</span>
                            </div>
                        )}

                    {post.kind === 'JOB_OFFER' &&
                        post.employerVerificationStatusLabel && (
                            <div className="flex items-center gap-2">
                                <BadgeCheck
                                    className="size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                <span>
                                    {post.employerVerificationStatusLabel}
                                </span>
                            </div>
                        )}

                    {post.city && (
                        <div className="flex items-center gap-2">
                            <MapPin
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            <span>{post.city}</span>
                        </div>
                    )}

                    {post.kind === 'LEGAL_UPDATE' && post.legalScopeLabel && (
                        <div className="flex items-center gap-2">
                            <Globe2
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            <span>{post.legalScopeLabel}</span>
                        </div>
                    )}

                    {post.kind === 'LEGAL_UPDATE' &&
                        post.legalImpactLevelLabel && (
                            <div className="flex items-center gap-2">
                                <AlertTriangle
                                    className="size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                <span>{post.legalImpactLevelLabel}</span>
                            </div>
                        )}

                    {post.kind === 'LEGAL_UPDATE' && post.isLegalAlert && (
                        <div className="flex items-center gap-2">
                            <AlertTriangle
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            <span>
                                {post.legalAlertTitle || 'Ważny alert prawny'}
                            </span>
                        </div>
                    )}

                    {post.kind === 'LEGAL_UPDATE' && post.effectiveFrom && (
                        <div className="flex items-center gap-2">
                            <CalendarClock
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            <span>
                                Obowiązuje od {formatDate(post.effectiveFrom)}
                            </span>
                        </div>
                    )}

                    {post.kind === 'EDUCATIONAL_MATERIAL' &&
                        post.materialTypeLabel && (
                            <div className="flex items-center gap-2">
                                <BookOpenCheck
                                    className="size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                <span>{post.materialTypeLabel}</span>
                            </div>
                        )}

                    {post.kind === 'EDUCATIONAL_MATERIAL' &&
                        post.courseStageLabel && (
                            <div className="flex items-center gap-2">
                                <GraduationCap
                                    className="size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                <span>{post.courseStageLabel}</span>
                            </div>
                        )}

                    {post.kind === 'EDUCATIONAL_MATERIAL' &&
                        post.materialDifficultyLevelLabel && (
                            <div className="flex items-center gap-2">
                                <Gauge
                                    className="size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                <span>{post.materialDifficultyLevelLabel}</span>
                            </div>
                        )}

                    {post.kind === 'EDUCATIONAL_MATERIAL' &&
                        post.estimatedLearningMinutes && (
                            <div className="flex items-center gap-2">
                                <TimerReset
                                    className="size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                <span>{post.estimatedLearningMinutes} min</span>
                            </div>
                        )}

                    {post.kind === 'EDUCATIONAL_MATERIAL' && priceSummary && (
                        <div className="flex items-center gap-2">
                            <CircleDollarSign
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            <span>{priceSummary}</span>
                        </div>
                    )}

                    {post.kind === 'EDUCATIONAL_MATERIAL' &&
                        post.ratingCount > 0 && (
                            <div className="flex items-center gap-2">
                                <Star
                                    className="size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                <span>Ocena {ratingLabel}</span>
                            </div>
                        )}

                    {post.kind === 'JOB_OFFER' && jobOfferType && (
                        <div className="flex items-center gap-2">
                            <Briefcase
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            <span>{jobOfferType}</span>
                        </div>
                    )}

                    {post.kind === 'JOB_OFFER' && contractType && (
                        <div className="flex items-center gap-2">
                            <Briefcase
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            <span>{contractType}</span>
                        </div>
                    )}

                    {post.kind === 'JOB_OFFER' && post.jobSalary && (
                        <div className="flex items-center gap-2">
                            <Banknote
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            <span>{post.jobSalary}</span>
                        </div>
                    )}

                    {post.kind === 'JOB_OFFER' && workSummary && (
                        <div className="flex items-center gap-2">
                            <Route
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            <span>{workSummary}</span>
                        </div>
                    )}

                    <div className="flex items-center gap-2">
                        <CalendarDays
                            className="size-4 shrink-0"
                            aria-hidden="true"
                        />
                        <span>
                            {formatDate(post.publishedAt, { long: true })}
                        </span>
                    </div>

                    <div className="flex items-center gap-2">
                        <Eye className="size-4 shrink-0" aria-hidden="true" />
                        <span>{post.viewCount} wyświetleń</span>
                    </div>

                    {post.ctaClickCount > 0 && (
                        <div className="flex items-center gap-2">
                            <MousePointerClick
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            <span>{post.ctaClickCount} kliknięć CTA</span>
                        </div>
                    )}

                    {post.kind === 'JOB_OFFER' &&
                        post.jobApplicationDeadline && (
                            <div className="flex items-center gap-2">
                                <CalendarClock
                                    className="size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                <span>
                                    Aplikuj do{' '}
                                    {formatDate(post.jobApplicationDeadline)}
                                </span>
                            </div>
                        )}

                    {post.kind === 'JOB_OFFER' && post.expiresAt && (
                        <div className="flex items-center gap-2">
                            <CalendarClock
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            <span>Ważna do {formatDate(post.expiresAt)}</span>
                        </div>
                    )}
                </div>

                <div className="flex flex-wrap gap-2">
                    <Button asChild variant="outline" size="sm">
                        <Link href={detailsHref}>
                            Czytaj więcej
                            <ArrowRight
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                        </Link>
                    </Button>

                    {post.kind === 'EDUCATIONAL_MATERIAL' && (
                        <>
                            <SavedMaterialButton
                                postUuid={post.uuid}
                                isSaved={post.isSaved}
                            />
                            <CompletedMaterialButton
                                postUuid={post.uuid}
                                isCompleted={post.isCompleted}
                            />
                        </>
                    )}

                    {post.kind === 'JOB_OFFER' && (
                        <SavedJobOfferButton
                            postUuid={post.uuid}
                            isSaved={post.isSaved}
                        />
                    )}
                </div>
            </CardContent>
        </Card>
    );
};
