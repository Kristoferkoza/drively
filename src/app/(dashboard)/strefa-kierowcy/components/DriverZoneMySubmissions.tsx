import Link from 'next/link';

import {
    CheckCircle2,
    ClipboardList,
    Clock,
    FileText,
    PencilLine,
    XCircle,
} from 'lucide-react';

import { Badge, type BadgeVariant } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

import { formatDate } from '@/lib/formatters/date';
import { driverZoneRoutes } from '@/lib/routes';

import type { DriverZoneModerationSubmission } from '../lib/schemas';
import {
    getDriverZoneKindBadgeVariant,
    getDriverZoneMaterialPriceSummary,
} from '../lib/utils';

interface DriverZoneMySubmissionsProps {
    submissions: DriverZoneModerationSubmission[];
}

const getStatusBadgeVariant = (status: string): BadgeVariant => {
    if (status === 'PUBLISHED') return 'success';
    if (status === 'REJECTED' || status === 'ARCHIVED') return 'destructive';
    if (status === 'CHANGES_REQUESTED') return 'warning';
    return 'pending';
};

const getSubmissionStatusDescription = (
    submission: DriverZoneModerationSubmission,
): string => {
    if (submission.status === 'PUBLISHED') {
        return 'Wpis został zaakceptowany i jest widoczny w Strefie kierowcy.';
    }

    if (submission.status === 'REJECTED') {
        return (
            'Zgłoszenie zostało odrzucone. Sprawdź powód i notatkę moderatora ' +
            'przed ponownym przygotowaniem treści.'
        );
    }

    if (submission.status === 'CHANGES_REQUESTED') {
        return (
            'Moderator poprosił o poprawki przed publikacją. Sprawdź notatkę, ' +
            'uzupełnij treść i przygotuj poprawioną wersję zgłoszenia.'
        );
    }

    if (submission.status === 'ARCHIVED') {
        return 'Wpis został zarchiwizowany i nie jest widoczny na publicznych listach.';
    }

    return (
        'Zgłoszenie czeka na decyzję moderatora. Po akceptacji pojawi się ' +
        'w odpowiedniej sekcji.'
    );
};

const getSubmissionDetailsHref = (
    submission: DriverZoneModerationSubmission,
): string | null => {
    if (submission.status !== 'PUBLISHED') return null;

    if (submission.kind === 'EDUCATIONAL_MATERIAL') {
        return driverZoneRoutes.educationalMaterialDetails.format({
            postUuid: submission.uuid,
        });
    }

    if (submission.kind === 'LEGAL_UPDATE') {
        return driverZoneRoutes.legalUpdateDetails.format({
            postUuid: submission.uuid,
        });
    }

    if (submission.kind === 'JOB_OFFER') {
        return driverZoneRoutes.jobOfferDetails.format({
            postUuid: submission.uuid,
        });
    }

    return null;
};

const getSubmissionIcon = (status: string) => {
    if (status === 'PUBLISHED') return CheckCircle2;
    if (status === 'CHANGES_REQUESTED') return PencilLine;
    if (status === 'REJECTED' || status === 'ARCHIVED') return XCircle;
    return Clock;
};

const getSubmissionSummary = (
    submission: DriverZoneModerationSubmission,
): string[] => {
    const summary: string[] = [];

    if (submission.kind === 'EDUCATIONAL_MATERIAL') {
        if (submission.materialTypeLabel)
            summary.push(submission.materialTypeLabel);
        if (submission.learningCategoryLabel) {
            summary.push(submission.learningCategoryLabel);
        }
        const priceSummary = getDriverZoneMaterialPriceSummary(submission);
        if (priceSummary) summary.push(priceSummary);
    }

    if (submission.kind === 'JOB_OFFER') {
        if (submission.organizationName)
            summary.push(submission.organizationName);
        if (submission.city) summary.push(submission.city);
        if (submission.jobOfferTypeLabel)
            summary.push(submission.jobOfferTypeLabel);
        if (submission.jobContractTypeLabel) {
            summary.push(submission.jobContractTypeLabel);
        }
    }

    if (submission.kind === 'LEGAL_UPDATE') {
        if (submission.legalScopeLabel)
            summary.push(submission.legalScopeLabel);
        if (submission.legalImpactLevelLabel) {
            summary.push(submission.legalImpactLevelLabel);
        }
    }

    return summary;
};

export const DriverZoneMySubmissions = ({
    submissions,
}: DriverZoneMySubmissionsProps) => {
    if (submissions.length === 0) {
        return (
            <Card>
                <CardContent className="space-y-2 p-6 text-center">
                    <ClipboardList
                        className="text-muted-foreground mx-auto size-8"
                        aria-hidden="true"
                    />
                    <h2 className="text-lg font-bold">Brak zgłoszeń</h2>
                    <p className="text-muted-foreground text-sm">
                        Po zgłoszeniu materiału albo oferty pracy zobaczysz
                        tutaj status moderacji oraz ewentualne uwagi moderatora.
                    </p>
                </CardContent>
            </Card>
        );
    }

    return (
        <div className="space-y-4">
            {submissions.map((submission) => {
                const Icon = getSubmissionIcon(submission.status);
                const detailsHref = getSubmissionDetailsHref(submission);
                const summary = getSubmissionSummary(submission);

                return (
                    <Card key={submission.uuid}>
                        <CardHeader className="space-y-4">
                            <div className="flex flex-wrap items-center gap-2">
                                <Badge
                                    variant={getDriverZoneKindBadgeVariant(
                                        submission.kind,
                                    )}
                                >
                                    {submission.kindLabel}
                                </Badge>
                                <Badge
                                    variant={getStatusBadgeVariant(
                                        submission.status,
                                    )}
                                >
                                    {submission.statusLabel}
                                </Badge>
                                {submission.licenseCategory && (
                                    <Badge variant="secondary">
                                        Kat. {submission.licenseCategory}
                                    </Badge>
                                )}
                                {submission.tags.slice(0, 3).map((tag) => (
                                    <Badge key={tag.value}>{tag.label}</Badge>
                                ))}
                            </div>

                            <div className="grid gap-4 lg:grid-cols-[1fr_auto] lg:items-start">
                                <div className="space-y-2">
                                    <h2 className="text-xl font-bold text-balance">
                                        {submission.title}
                                    </h2>
                                    <p className="text-muted-foreground max-w-3xl text-sm">
                                        {submission.excerpt}
                                    </p>
                                    {summary.length > 0 && (
                                        <p className="text-muted-foreground text-sm">
                                            {summary.join(' · ')}
                                        </p>
                                    )}
                                </div>

                                {detailsHref && (
                                    <Button asChild size="sm" variant="outline">
                                        <Link href={detailsHref}>
                                            <FileText
                                                className="size-4 shrink-0"
                                                aria-hidden="true"
                                            />
                                            Zobacz wpis
                                        </Link>
                                    </Button>
                                )}
                            </div>
                        </CardHeader>

                        <CardContent className="space-y-4">
                            <div className="grid gap-3 md:grid-cols-3">
                                <div className="rounded-lg border p-3 text-sm">
                                    <p className="text-muted-foreground">
                                        Zgłoszono
                                    </p>
                                    <p className="font-bold">
                                        {formatDate(submission.createdAt)}
                                    </p>
                                </div>
                                <div className="rounded-lg border p-3 text-sm">
                                    <p className="text-muted-foreground">
                                        Ostatnia zmiana
                                    </p>
                                    <p className="font-bold">
                                        {formatDate(submission.updatedAt)}
                                    </p>
                                </div>
                                <div className="rounded-lg border p-3 text-sm">
                                    <p className="text-muted-foreground">
                                        Status
                                    </p>
                                    <p className="font-bold">
                                        {submission.statusLabel}
                                    </p>
                                </div>
                            </div>

                            <div className="flex gap-3 rounded-lg border p-4 text-sm">
                                <Icon
                                    className="text-muted-foreground mt-0.5 size-5 shrink-0"
                                    aria-hidden="true"
                                />
                                <div className="space-y-1">
                                    <p className="font-bold">
                                        {submission.statusLabel}
                                    </p>
                                    <p className="text-muted-foreground leading-6">
                                        {getSubmissionStatusDescription(
                                            submission,
                                        )}
                                    </p>
                                </div>
                            </div>

                            {(submission.status === 'REJECTED' ||
                                submission.status === 'CHANGES_REQUESTED') && (
                                <div className="space-y-2 rounded-lg border p-4 text-sm">
                                    <h3 className="font-bold">
                                        {submission.status ===
                                        'CHANGES_REQUESTED'
                                            ? 'Co poprawić?'
                                            : 'Powód odrzucenia'}
                                    </h3>
                                    <p className="text-muted-foreground leading-6">
                                        {submission.status ===
                                        'CHANGES_REQUESTED'
                                            ? 'Moderator zostawił wskazówki do poprawy zgłoszenia.'
                                            : submission.rejectionReasonLabel ||
                                              'Moderator nie wybrał strukturalnego powodu.'}
                                    </p>
                                    {submission.moderationNote && (
                                        <p
                                            className={
                                                'text-muted-foreground leading-6 ' +
                                                'whitespace-pre-line'
                                            }
                                        >
                                            {submission.moderationNote}
                                        </p>
                                    )}
                                </div>
                            )}
                        </CardContent>
                    </Card>
                );
            })}
        </div>
    );
};
