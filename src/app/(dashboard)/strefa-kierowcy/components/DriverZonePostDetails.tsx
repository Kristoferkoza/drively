import Link from 'next/link';

import {
    AlertTriangle,
    ArrowUpRight,
    BadgeCheck,
    Banknote,
    BookOpenCheck,
    Briefcase,
    CalendarClock,
    CalendarDays,
    CircleDollarSign,
    Eye,
    FileCheck2,
    Gauge,
    Globe2,
    GraduationCap,
    LinkIcon,
    Mail,
    MapPin,
    MousePointerClick,
    Phone,
    Route,
    School,
    Star,
    Target,
    TimerReset,
    UserRound,
} from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';

import { formatDate } from '@/lib/formatters/date';
import { driverZoneApiPaths } from '@/server/api-paths/driver-zone';

import type { DriverZonePost } from '../lib/schemas';
import {
    getDriverZoneKindBadgeVariant,
    getDriverZoneMaterialPriceSummary,
    getDriverZonePostExternalActionLabel,
} from '../lib/utils';
import { CompletedMaterialButton } from './CompletedMaterialButton';
import { DriverZoneContentReportDialog } from './DriverZoneContentReportDialog';
import { DriverZoneMaterialCheckoutButton } from './DriverZoneMaterialCheckoutButton';
import { MaterialRatingControl } from './MaterialRatingControl';
import { SavedJobOfferButton } from './SavedJobOfferButton';
import { SavedMaterialButton } from './SavedMaterialButton';

interface DriverZonePostDetailsProps {
    post: DriverZonePost;
}

interface StructuredDetailsProps {
    post: DriverZonePost;
}

const getDriverZoneCtaRedirectHref = (
    postUuid: string,
    target: 'author' | 'employer' | 'external' | 'purchase' | 'source',
): string => {
    const baseHref = driverZoneApiPaths.postCtaRedirect.format({ postUuid });
    return `${baseHref}?target=${target}`;
};

const getTextParagraphs = (value: string): string[] =>
    value
        .split('\n')
        .map((paragraph) => paragraph.trim())
        .filter(Boolean);

const EducationalMaterialStructuredDetails = ({
    post,
}: StructuredDetailsProps) => {
    if (post.kind !== 'EDUCATIONAL_MATERIAL') return null;

    const priceSummary = getDriverZoneMaterialPriceSummary(post);
    const learningDetails = [
        post.materialTypeLabel,
        post.learningCategoryLabel,
        post.courseStageLabel,
        post.materialDifficultyLevelLabel,
        post.materialDurationRangeLabel,
    ].filter(Boolean);
    const authorDetails = [
        post.authorRole,
        post.authorCity,
        post.authorSchoolName,
    ].filter(Boolean);
    const hasAuthorProfile = Boolean(
        authorDetails.length > 0 ||
        post.authorUrl ||
        post.authorBio ||
        post.authorVerificationStatusLabel ||
        post.authorPublishedMaterialsCount > 0,
    );

    if (
        learningDetails.length === 0 &&
        !priceSummary &&
        !post.learningGoal &&
        !post.practiceTasks &&
        !post.recommendedAfterProblem &&
        !hasAuthorProfile
    ) {
        return null;
    }

    return (
        <div className="grid gap-4 md:grid-cols-2">
            {(learningDetails.length > 0 || priceSummary) && (
                <div className="bg-muted/40 space-y-3 rounded-lg border p-4">
                    <h2 className="text-base font-bold">Szczegóły materiału</h2>
                    <div className="text-muted-foreground space-y-3 text-sm">
                        {post.materialTypeLabel && (
                            <div className="flex items-start gap-2">
                                <BookOpenCheck
                                    className="mt-0.5 size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                <span>{post.materialTypeLabel}</span>
                            </div>
                        )}

                        {post.learningCategoryLabel && (
                            <div className="flex items-start gap-2">
                                <Route
                                    className="mt-0.5 size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                <span>{post.learningCategoryLabel}</span>
                            </div>
                        )}

                        {post.courseStageLabel && (
                            <div className="flex items-start gap-2">
                                <GraduationCap
                                    className="mt-0.5 size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                <span>{post.courseStageLabel}</span>
                            </div>
                        )}

                        {post.materialDifficultyLevelLabel && (
                            <div className="flex items-start gap-2">
                                <Gauge
                                    className="mt-0.5 size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                <span>{post.materialDifficultyLevelLabel}</span>
                            </div>
                        )}

                        {post.estimatedLearningMinutes && (
                            <div className="flex items-start gap-2">
                                <TimerReset
                                    className="mt-0.5 size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                <span>{post.estimatedLearningMinutes} min</span>
                            </div>
                        )}

                        {priceSummary && (
                            <div className="flex items-start gap-2">
                                <CircleDollarSign
                                    className="mt-0.5 size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                <span>{priceSummary}</span>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {(post.learningGoal ||
                post.practiceTasks ||
                post.recommendedAfterProblem) && (
                <div className="bg-muted/40 space-y-3 rounded-lg border p-4 md:col-span-2">
                    <h2 className="text-base font-bold">Efekt po materiale</h2>
                    <div className="text-muted-foreground grid gap-3 text-sm md:grid-cols-2">
                        {post.learningGoal && (
                            <div className="flex items-start gap-2">
                                <Target
                                    className="mt-0.5 size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                <span>{post.learningGoal}</span>
                            </div>
                        )}

                        {post.recommendedAfterProblem && (
                            <div className="flex items-start gap-2">
                                <Route
                                    className="mt-0.5 size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                <span>
                                    Pomaga przy: {post.recommendedAfterProblem}
                                </span>
                            </div>
                        )}

                        {post.practiceTasks && (
                            <div className="flex items-start gap-2 md:col-span-2">
                                <BookOpenCheck
                                    className="mt-0.5 size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                <span>{post.practiceTasks}</span>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {hasAuthorProfile && (
                <div className="bg-muted/40 space-y-3 rounded-lg border p-4">
                    <h2 className="text-base font-bold">Profil autora</h2>
                    <div className="text-muted-foreground space-y-3 text-sm leading-6">
                        {post.authorVerificationStatusLabel && (
                            <div className="flex items-start gap-2">
                                <BadgeCheck
                                    className="mt-0.5 size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                <span>
                                    {post.authorVerificationStatusLabel}
                                </span>
                            </div>
                        )}

                        {authorDetails.length > 0 && (
                            <div className="flex items-start gap-2">
                                <School
                                    className="mt-0.5 size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                <span>{authorDetails.join(' · ')}</span>
                            </div>
                        )}

                        {post.authorPublishedMaterialsCount > 0 && (
                            <p>
                                Opublikowane materiały autora:{' '}
                                {post.authorPublishedMaterialsCount}
                            </p>
                        )}

                        {post.authorBio && <p>{post.authorBio}</p>}

                        {post.authorUrl && (
                            <Button asChild size="sm" variant="outline">
                                <Link
                                    href={getDriverZoneCtaRedirectHref(
                                        post.uuid,
                                        'author',
                                    )}
                                    target="_blank"
                                    rel="noreferrer"
                                >
                                    Profil autora
                                    <ArrowUpRight
                                        className="size-4 shrink-0"
                                        aria-hidden="true"
                                    />
                                </Link>
                            </Button>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

const LegalUpdateStructuredDetails = ({ post }: StructuredDetailsProps) => {
    if (post.kind !== 'LEGAL_UPDATE') return null;

    const impactSummaries = [
        { label: 'Dla kursanta', value: post.summaryForLearners },
        { label: 'Dla szkoły', value: post.summaryForSchools },
        { label: 'Dla instruktora', value: post.summaryForInstructors },
        {
            label: 'Dla kierowcy zawodowego',
            value: post.summaryForProfessionalDrivers,
        },
    ].filter((item) => item.value);
    const checkedBy = [post.checkedByName, post.checkedByRole]
        .filter(Boolean)
        .join(' · ');
    const hasLegalMeta = Boolean(
        post.legalScopeLabel ||
        post.legalImpactLevelLabel ||
        post.effectiveFrom ||
        post.lastVerifiedAt ||
        checkedBy,
    );

    return (
        <div className="space-y-4">
            {post.isLegalAlert && (
                <div className="bg-muted/40 space-y-3 rounded-lg border p-4">
                    <div className="flex items-start gap-2">
                        <AlertTriangle
                            className="mt-0.5 size-4 shrink-0"
                            aria-hidden="true"
                        />
                        <div className="space-y-1">
                            <h2 className="text-base font-bold">
                                {post.legalAlertTitle || 'Ważny alert prawny'}
                            </h2>
                            {post.legalAlertSummary && (
                                <p className="text-muted-foreground text-sm leading-6">
                                    {post.legalAlertSummary}
                                </p>
                            )}
                            {post.legalAlertExpiresAt && (
                                <p className="text-muted-foreground text-sm">
                                    Alert widoczny do{' '}
                                    {formatDate(post.legalAlertExpiresAt)}
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {hasLegalMeta && (
                <div className="bg-muted/40 space-y-3 rounded-lg border p-4">
                    <h2 className="text-base font-bold">
                        Standard aktualności
                    </h2>
                    <div className="text-muted-foreground grid gap-3 text-sm md:grid-cols-2">
                        {post.legalScopeLabel && (
                            <div className="flex items-start gap-2">
                                <Globe2
                                    className="mt-0.5 size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                <span>Zakres: {post.legalScopeLabel}</span>
                            </div>
                        )}

                        {post.legalImpactLevelLabel && (
                            <div className="flex items-start gap-2">
                                <AlertTriangle
                                    className="mt-0.5 size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                <span>Wpływ: {post.legalImpactLevelLabel}</span>
                            </div>
                        )}

                        {post.effectiveFrom && (
                            <div className="flex items-start gap-2">
                                <CalendarClock
                                    className="mt-0.5 size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                <span>
                                    Obowiązuje od{' '}
                                    {formatDate(post.effectiveFrom)}
                                </span>
                            </div>
                        )}

                        {post.lastVerifiedAt && (
                            <div className="flex items-start gap-2">
                                <FileCheck2
                                    className="mt-0.5 size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                <span>
                                    Zweryfikowano{' '}
                                    {formatDate(post.lastVerifiedAt)}
                                </span>
                            </div>
                        )}

                        {checkedBy && (
                            <div className="flex items-start gap-2 md:col-span-2">
                                <BadgeCheck
                                    className="mt-0.5 size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                <span>Sprawdzone przez: {checkedBy}</span>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {impactSummaries.length > 0 && (
                <div className="grid gap-4 md:grid-cols-2">
                    {impactSummaries.map((item) => (
                        <div
                            key={item.label}
                            className="bg-muted/40 space-y-2 rounded-lg border p-4"
                        >
                            <h2 className="text-base font-bold">
                                {item.label}
                            </h2>
                            <p className="text-muted-foreground text-sm leading-6">
                                {item.value}
                            </p>
                        </div>
                    ))}
                </div>
            )}

            <div className="bg-muted/40 rounded-lg border p-4 text-sm leading-6">
                <p className="font-bold">Informacja prawna</p>
                <p className="text-muted-foreground mt-2">
                    Ta aktualność ma charakter informacyjny. Przy decyzjach
                    formalnych sprawdź źródło urzędowe i datę obowiązywania
                    komunikatu.
                </p>
            </div>
        </div>
    );
};

const JobOfferStructuredDetails = ({ post }: StructuredDetailsProps) => {
    if (post.kind !== 'JOB_OFFER') return null;

    const requirements = getTextParagraphs(post.jobRequirements);
    const responsibilities = getTextParagraphs(post.jobResponsibilities);
    const jobOfferType = post.jobOfferTypeLabel || post.jobOfferType;
    const contractType = post.jobContractTypeLabel || post.jobContractType;
    const workMode = post.jobWorkModeLabel || post.jobWorkMode;
    const experienceLevel =
        post.jobExperienceLevelLabel || post.jobExperienceLevel;
    const workDetails = [
        jobOfferType,
        contractType,
        workMode,
        post.jobWorkSystem,
        experienceLevel,
    ].filter(Boolean);

    if (
        requirements.length === 0 &&
        responsibilities.length === 0 &&
        workDetails.length === 0 &&
        !post.jobSalary &&
        !post.jobBenefits &&
        !post.employerDescription &&
        !post.employerVerificationStatusLabel &&
        !post.employerWebsiteUrl &&
        !post.jobApplicationDeadline &&
        !post.isRemoteRecruitment
    ) {
        return null;
    }

    return (
        <div className="grid gap-4 md:grid-cols-2">
            {requirements.length > 0 && (
                <div className="bg-muted/40 space-y-3 rounded-lg border p-4">
                    <h2 className="text-base font-bold">Wymagania</h2>
                    <div className="text-muted-foreground space-y-2 text-sm leading-6">
                        {requirements.map((paragraph) => (
                            <p key={paragraph}>{paragraph}</p>
                        ))}
                    </div>
                </div>
            )}

            {responsibilities.length > 0 && (
                <div className="bg-muted/40 space-y-3 rounded-lg border p-4">
                    <h2 className="text-base font-bold">Obowiązki</h2>
                    <div className="text-muted-foreground space-y-2 text-sm leading-6">
                        {responsibilities.map((paragraph) => (
                            <p key={paragraph}>{paragraph}</p>
                        ))}
                    </div>
                </div>
            )}

            {(workDetails.length > 0 ||
                post.jobSalary ||
                post.jobApplicationDeadline ||
                post.isRemoteRecruitment) && (
                <div className="bg-muted/40 space-y-3 rounded-lg border p-4 md:col-span-2">
                    <h2 className="text-base font-bold">Warunki pracy</h2>
                    <div className="text-muted-foreground grid gap-3 text-sm md:grid-cols-2">
                        {workDetails.length > 0 && (
                            <div className="flex items-start gap-2">
                                <Route
                                    className="mt-0.5 size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                <span>{workDetails.join(' · ')}</span>
                            </div>
                        )}

                        {post.jobSalary && (
                            <div className="flex items-start gap-2">
                                <Banknote
                                    className="mt-0.5 size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                <span>{post.jobSalary}</span>
                            </div>
                        )}

                        {post.jobApplicationDeadline && (
                            <div className="flex items-start gap-2">
                                <CalendarClock
                                    className="mt-0.5 size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                <span>
                                    Termin aplikowania:{' '}
                                    {formatDate(post.jobApplicationDeadline)}
                                </span>
                            </div>
                        )}

                        {post.isRemoteRecruitment && (
                            <div className="flex items-start gap-2">
                                <Globe2
                                    className="mt-0.5 size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                <span>Możliwa rekrutacja zdalna</span>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {post.jobBenefits && (
                <div className="bg-muted/40 space-y-3 rounded-lg border p-4 md:col-span-2">
                    <h2 className="text-base font-bold">Benefity i wsparcie</h2>
                    <p className="text-muted-foreground text-sm leading-6">
                        {post.jobBenefits}
                    </p>
                </div>
            )}

            {(post.employerDescription ||
                post.employerVerificationStatusLabel ||
                post.employerWebsiteUrl) && (
                <div className="bg-muted/40 space-y-3 rounded-lg border p-4 md:col-span-2">
                    <h2 className="text-base font-bold">Pracodawca</h2>
                    <div className="text-muted-foreground space-y-3 text-sm leading-6">
                        {post.employerVerificationStatusLabel && (
                            <div className="flex items-start gap-2">
                                <BadgeCheck
                                    className="mt-0.5 size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                <span>
                                    {post.employerVerificationStatusLabel}
                                </span>
                            </div>
                        )}

                        {post.employerDescription && (
                            <p>{post.employerDescription}</p>
                        )}

                        {post.employerWebsiteUrl && (
                            <Button asChild size="sm" variant="outline">
                                <Link
                                    href={getDriverZoneCtaRedirectHref(
                                        post.uuid,
                                        'employer',
                                    )}
                                    target="_blank"
                                    rel="noreferrer"
                                >
                                    Strona firmy
                                    <ArrowUpRight
                                        className="size-4 shrink-0"
                                        aria-hidden="true"
                                    />
                                </Link>
                            </Button>
                        )}
                    </div>
                </div>
            )}

            <div className="bg-muted/40 rounded-lg border p-4 text-sm leading-6 md:col-span-2">
                <p className="font-bold">Informacja o rekrutacji</p>
                <p className="text-muted-foreground mt-2">
                    Drively prezentuje ogłoszenie informacyjnie i nie jest
                    stroną umowy ani procesu rekrutacyjnego. Przed aplikowaniem
                    sprawdź dane pracodawcy, warunki współpracy i sposób
                    kontaktu.
                </p>
            </div>
        </div>
    );
};

const ContentFreshnessNotice = ({ post }: StructuredDetailsProps) => {
    if (post.contentFreshnessStatus === 'CURRENT') return null;

    return (
        <div className="bg-muted/40 space-y-2 rounded-lg border p-4 text-sm leading-6">
            <div className="flex items-start gap-2">
                <AlertTriangle
                    className="mt-0.5 size-4 shrink-0"
                    aria-hidden="true"
                />
                <div className="space-y-1">
                    <p className="font-bold">
                        {post.contentFreshnessStatusLabel}
                    </p>
                    {post.contentFreshnessNote && (
                        <p className="text-muted-foreground">
                            {post.contentFreshnessNote}
                        </p>
                    )}
                    {post.contentLastReviewedAt && (
                        <p className="text-muted-foreground">
                            Ostatnio sprawdzono{' '}
                            {formatDate(post.contentLastReviewedAt)}
                        </p>
                    )}
                </div>
            </div>
        </div>
    );
};

export const DriverZonePostDetails = ({ post }: DriverZonePostDetailsProps) => {
    const paragraphs = getTextParagraphs(post.content);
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
    const phoneHref = post.contactPhone.replace(/\s+/g, '');
    const hasResourceBox = Boolean(
        post.kind === 'EDUCATIONAL_MATERIAL' ||
        post.kind === 'JOB_OFFER' ||
        post.kind === 'LEGAL_UPDATE' ||
        post.sourceLabel ||
        post.sourceUrl ||
        post.externalUrl ||
        post.purchaseUrl ||
        post.contactEmail ||
        post.contactPhone,
    );

    return (
        <Card>
            <CardHeader className="space-y-4">
                <div className="flex flex-wrap items-center gap-2">
                    {post.isLegalAlert && (
                        <Badge variant="warning">Alert</Badge>
                    )}

                    {post.isFeatured && <Badge>Polecane</Badge>}

                    {post.contentFreshnessStatus !== 'CURRENT' && (
                        <Badge variant="warning">
                            {post.contentFreshnessStatusLabel}
                        </Badge>
                    )}

                    {post.commercialLabelLabel && (
                        <Badge variant="pending">
                            {post.commercialLabelLabel}
                        </Badge>
                    )}

                    <Badge variant={getDriverZoneKindBadgeVariant(post.kind)}>
                        {post.kindLabel}
                    </Badge>

                    {post.authorVerificationStatusLabel && (
                        <Badge variant="success">
                            {post.authorVerificationStatusLabel}
                        </Badge>
                    )}

                    {post.kind === 'JOB_OFFER' &&
                        post.employerVerificationStatusLabel && (
                            <Badge variant="success">
                                {post.employerVerificationStatusLabel}
                            </Badge>
                        )}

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

                    {post.kind === 'JOB_OFFER' && post.jobContractTypeLabel && (
                        <Badge variant="secondary">
                            {post.jobContractTypeLabel}
                        </Badge>
                    )}

                    {post.city && <Badge>{post.city}</Badge>}

                    {post.tags.map((tag) => (
                        <Badge key={tag.value} variant="secondary">
                            {tag.label}
                        </Badge>
                    ))}
                </div>

                <p className="text-muted-foreground max-w-3xl text-sm text-balance">
                    {post.excerpt}
                </p>
            </CardHeader>

            <CardContent className="space-y-6">
                <div className="text-muted-foreground grid gap-3 text-sm md:grid-cols-3">
                    <div className="flex items-center gap-2">
                        <UserRound
                            className="size-4 shrink-0"
                            aria-hidden="true"
                        />
                        <span>{displayAuthor}</span>
                    </div>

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

                    <div className="flex items-center gap-2">
                        <CalendarDays
                            className="size-4 shrink-0"
                            aria-hidden="true"
                        />
                        <span>
                            {formatDate(post.publishedAt, { long: true })}
                        </span>
                    </div>

                    {post.contentFreshnessStatus !== 'CURRENT' &&
                        post.contentFreshnessStatusLabel && (
                            <div className="flex items-center gap-2">
                                <AlertTriangle
                                    className="size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                <span>{post.contentFreshnessStatusLabel}</span>
                            </div>
                        )}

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

                    {post.kind === 'LEGAL_UPDATE' && (
                        <div className="flex items-center gap-2">
                            <FileCheck2
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            <span>
                                Aktualizacja {formatDate(post.updatedAt)}
                            </span>
                        </div>
                    )}

                    {post.kind === 'EDUCATIONAL_MATERIAL' && (
                        <div className="flex items-center gap-2">
                            <Star
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            <span>{ratingSummary}</span>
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

                    {post.kind === 'JOB_OFFER' && jobOfferType && (
                        <div className="flex items-center gap-2">
                            <Briefcase
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            <span>{jobOfferType}</span>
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

                <Separator />

                <ContentFreshnessNotice post={post} />

                <div className="space-y-4 text-sm leading-7 md:text-base">
                    {paragraphs.map((paragraph) => (
                        <p key={paragraph}>{paragraph}</p>
                    ))}
                </div>

                <EducationalMaterialStructuredDetails post={post} />

                <JobOfferStructuredDetails post={post} />

                <LegalUpdateStructuredDetails post={post} />

                {post.kind === 'EDUCATIONAL_MATERIAL' && (
                    <MaterialRatingControl
                        postUuid={post.uuid}
                        myRating={post.myRating}
                    />
                )}

                {hasResourceBox && (
                    <div className="bg-muted/40 space-y-4 rounded-lg border p-4">
                        {post.sourceLabel && (
                            <div className="text-muted-foreground flex items-center gap-2 text-sm">
                                <LinkIcon
                                    className="size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                <span>Źródło: {post.sourceLabel}</span>
                            </div>
                        )}

                        {post.isDrivelyIntermediated && (
                            <p className="text-muted-foreground text-sm">
                                Ten materiał jest obsługiwany przez Drively jako
                                pośrednika kontaktu lub zakupu.
                            </p>
                        )}

                        <div className="flex flex-wrap gap-2">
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

                            {post.externalUrl && (
                                <Button asChild>
                                    <Link
                                        href={getDriverZoneCtaRedirectHref(
                                            post.uuid,
                                            'external',
                                        )}
                                        target="_blank"
                                        rel="noreferrer"
                                    >
                                        {getDriverZonePostExternalActionLabel(
                                            post,
                                        )}
                                        <ArrowUpRight
                                            className="size-4 shrink-0"
                                            aria-hidden="true"
                                        />
                                    </Link>
                                </Button>
                            )}

                            {post.requiresPayment && (
                                <DriverZoneMaterialCheckoutButton
                                    postUuid={post.uuid}
                                    hasAccess={post.hasAccess}
                                />
                            )}

                            {post.purchaseUrl && !post.requiresPayment && (
                                <Button asChild variant="outline">
                                    <Link
                                        href={getDriverZoneCtaRedirectHref(
                                            post.uuid,
                                            'purchase',
                                        )}
                                        target="_blank"
                                        rel="noreferrer"
                                    >
                                        Zobacz ofertę zakupu
                                        <ArrowUpRight
                                            className="size-4 shrink-0"
                                            aria-hidden="true"
                                        />
                                    </Link>
                                </Button>
                            )}

                            {post.contactEmail && (
                                <Button asChild variant="outline">
                                    <Link href={`mailto:${post.contactEmail}`}>
                                        Napisz e-mail
                                        <Mail
                                            className="size-4 shrink-0"
                                            aria-hidden="true"
                                        />
                                    </Link>
                                </Button>
                            )}

                            {post.contactPhone && (
                                <Button asChild variant="outline">
                                    <Link href={`tel:${phoneHref}`}>
                                        Zadzwoń
                                        <Phone
                                            className="size-4 shrink-0"
                                            aria-hidden="true"
                                        />
                                    </Link>
                                </Button>
                            )}

                            <DriverZoneContentReportDialog
                                postUuid={post.uuid}
                                kind={post.kind}
                                isReportedByMe={post.isReportedByMe}
                            />

                            {post.sourceUrl && (
                                <Button asChild variant="outline">
                                    <Link
                                        href={getDriverZoneCtaRedirectHref(
                                            post.uuid,
                                            'source',
                                        )}
                                        target="_blank"
                                        rel="noreferrer"
                                    >
                                        Zobacz źródło
                                        <ArrowUpRight
                                            className="size-4 shrink-0"
                                            aria-hidden="true"
                                        />
                                    </Link>
                                </Button>
                            )}
                        </div>
                    </div>
                )}
            </CardContent>
        </Card>
    );
};
