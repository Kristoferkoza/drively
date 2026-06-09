import type { ComponentType } from 'react';

import {
    ArchiveX,
    CheckCircle2,
    Clock,
    ExternalLink,
    PencilLine,
} from 'lucide-react';

import { SingleSelect } from '@/components/select';
import { Badge, type BadgeVariant } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Textarea } from '@/components/ui/textarea';

import { formatDate } from '@/lib/formatters/date';

import { resolveDriverZoneSubmission } from '../lib/actions';
import type {
    DriverZoneModerationSubmission,
    DriverZoneSubmissionModerationAction,
    DriverZoneSubmissionRejectionReason,
} from '../lib/schemas';
import {
    getDriverZoneKindBadgeVariant,
    getDriverZoneMaterialPriceSummary,
} from '../lib/utils';

interface DriverZoneSubmissionModerationQueueProps {
    posts: DriverZoneModerationSubmission[];
}

interface SubmissionModerationActionFormProps {
    postUuid: string;
    action: DriverZoneSubmissionModerationAction;
    label: string;
    description: string;
    icon: ComponentType<{ className?: string }>;
    variant: 'default' | 'destructive' | 'outline';
    requiresRejectionReason?: boolean;
    requiresNote?: boolean;
}

const REJECTION_REASON_OPTIONS: Array<{
    value: DriverZoneSubmissionRejectionReason;
    label: string;
}> = [
    { value: 'SPAM', label: 'Spam' },
    { value: 'LOW_QUALITY', label: 'Niska jakość' },
    { value: 'WRONG_CATEGORY', label: 'Błędna kategoria' },
    { value: 'UNCLEAR_OFFER', label: 'Niejasna oferta' },
    { value: 'RULES_VIOLATION', label: 'Naruszenie regulaminu' },
    { value: 'MISSING_AUTHOR_DATA', label: 'Brak danych autora' },
    { value: 'OTHER', label: 'Inny powód' },
];

const PUBLISH_SUBMISSION_DESCRIPTION =
    'Zweryfikuj zgłoszenie i opublikuj wpis w odpowiedniej sekcji.';
const REQUEST_CHANGES_SUBMISSION_DESCRIPTION =
    'Oddaj zgłoszenie autorowi z konkretną listą poprawek przed publikacją.';
const REJECT_SUBMISSION_DESCRIPTION =
    'Odrzuć zgłoszenie, zapisując powód i krótką notatkę dla historii moderacji.';

const getStatusBadgeVariant = (status: string): BadgeVariant => {
    if (status === 'PUBLISHED') return 'success';
    if (status === 'ARCHIVED' || status === 'REJECTED') return 'destructive';
    return 'pending';
};

const SubmissionModerationActionForm = ({
    postUuid,
    action,
    label,
    description,
    icon: Icon,
    variant,
    requiresRejectionReason = false,
    requiresNote = false,
}: SubmissionModerationActionFormProps) => (
    <form
        action={resolveDriverZoneSubmission.bind(null, postUuid, action)}
        className="space-y-3 rounded-lg border p-4"
    >
        <div className="space-y-1">
            <p className="text-sm font-bold">{label}</p>
            <p className="text-muted-foreground text-sm">{description}</p>
        </div>

        {requiresRejectionReason && (
            <SingleSelect
                id={`${postUuid}-${action}-rejection-reason`}
                name="rejectionReason"
                label="Powód odrzucenia"
                placeholder="Wybierz powód"
                options={REJECTION_REASON_OPTIONS}
                defaultValue=""
                showClearOption={false}
                required
            />
        )}

        <div className="space-y-2">
            <Label htmlFor={`${postUuid}-${action}-note`}>
                Notatka moderatora
            </Label>
            <Textarea
                id={`${postUuid}-${action}-note`}
                name="note"
                maxLength={500}
                placeholder={
                    requiresNote
                        ? 'Wypisz konkretnie, co autor powinien poprawić.'
                        : 'Dodaj krótkie uzasadnienie decyzji.'
                }
                required={requiresNote}
            />
        </div>

        <Button type="submit" variant={variant} size="sm">
            <Icon className="size-4 shrink-0" aria-hidden="true" />
            {label}
        </Button>
    </form>
);

const SubmissionField = ({
    label,
    value,
}: {
    label: string;
    value: string | number | null;
}) => {
    if (value === null || value === '') return null;

    return (
        <div className="space-y-1 rounded-lg border p-3 text-sm">
            <p className="text-muted-foreground">{label}</p>
            <p className="font-bold">{value}</p>
        </div>
    );
};

const getSalaryRangeLabel = (post: DriverZoneModerationSubmission): string => {
    if (post.jobSalaryMin === null || post.jobSalaryMax === null) {
        return '';
    }

    const salaryMin = post.jobSalaryMin.toLocaleString('pl-PL');
    const salaryMax = post.jobSalaryMax.toLocaleString('pl-PL');

    return `${salaryMin} - ${salaryMax} PLN`;
};

export const DriverZoneSubmissionModerationQueue = ({
    posts,
}: DriverZoneSubmissionModerationQueueProps) => {
    if (posts.length === 0) {
        return (
            <Card>
                <CardContent className="space-y-2 p-6 text-center">
                    <Clock
                        className="text-muted-foreground mx-auto size-8"
                        aria-hidden="true"
                    />
                    <h2 className="text-lg font-bold">
                        Brak zgłoszeń do moderacji
                    </h2>
                    <p className="text-muted-foreground text-sm">
                        W kolejce nie ma nowych materiałów ani ofert pracy
                        czekających na decyzję moderatora.
                    </p>
                </CardContent>
            </Card>
        );
    }

    return (
        <div className="space-y-4">
            {posts.map((post) => {
                const displayAuthor = post.organizationName || post.authorName;
                const salaryRange = getSalaryRangeLabel(post);
                const priceSummary = getDriverZoneMaterialPriceSummary(post);
                const applicationDeadline = post.jobApplicationDeadline
                    ? formatDate(post.jobApplicationDeadline)
                    : null;
                const remoteRecruitment =
                    post.kind === 'JOB_OFFER'
                        ? post.isRemoteRecruitment
                            ? 'Tak'
                            : 'Nie'
                        : null;

                return (
                    <Card key={post.uuid}>
                        <CardHeader className="space-y-4">
                            <div className="flex flex-wrap items-center gap-2">
                                <Badge
                                    variant={getDriverZoneKindBadgeVariant(
                                        post.kind,
                                    )}
                                >
                                    {post.kindLabel}
                                </Badge>
                                <Badge
                                    variant={getStatusBadgeVariant(post.status)}
                                >
                                    {post.statusLabel}
                                </Badge>
                                {post.licenseCategory && (
                                    <Badge variant="secondary">
                                        Kat. {post.licenseCategory}
                                    </Badge>
                                )}
                                {post.contentFreshnessStatus !== 'CURRENT' && (
                                    <Badge variant="warning">
                                        {post.contentFreshnessStatusLabel}
                                    </Badge>
                                )}
                                {post.materialTypeLabel && (
                                    <Badge variant="secondary">
                                        {post.materialTypeLabel}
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
                                {post.commercialLabelLabel && (
                                    <Badge variant="pending">
                                        {post.commercialLabelLabel}
                                    </Badge>
                                )}
                                {post.employerVerificationStatusLabel && (
                                    <Badge variant="pending">
                                        {post.employerVerificationStatusLabel}
                                    </Badge>
                                )}
                                {post.jobContractTypeLabel && (
                                    <Badge variant="secondary">
                                        {post.jobContractTypeLabel}
                                    </Badge>
                                )}
                                {post.city && <Badge>{post.city}</Badge>}
                                {post.tags.map((tag) => (
                                    <Badge key={tag.value}>{tag.label}</Badge>
                                ))}
                            </div>

                            <div className="space-y-2">
                                <h2 className="text-xl font-bold text-balance">
                                    {post.title}
                                </h2>
                                <p className="text-muted-foreground max-w-3xl text-sm">
                                    {post.excerpt}
                                </p>
                                <div className="text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 text-sm">
                                    <span>Autor: {displayAuthor}</span>
                                    {post.authorEmail && (
                                        <span>E-mail: {post.authorEmail}</span>
                                    )}
                                    <span>
                                        Zgłoszono: {formatDate(post.createdAt)}
                                    </span>
                                </div>
                            </div>
                        </CardHeader>

                        <CardContent className="space-y-5">
                            <div className="space-y-3">
                                <h3 className="font-bold">Treść zgłoszenia</h3>
                                <div className="bg-muted/40 rounded-lg border p-4 text-sm leading-6 whitespace-pre-line">
                                    {post.content}
                                </div>
                            </div>

                            <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                                <SubmissionField
                                    label="Organizacja"
                                    value={post.organizationName}
                                />
                                <SubmissionField
                                    label="Status firmy"
                                    value={post.employerVerificationStatusLabel}
                                />
                                <SubmissionField
                                    label="Strona firmy"
                                    value={post.employerWebsiteUrl}
                                />
                                <SubmissionField
                                    label="Miasto"
                                    value={post.city}
                                />
                                <SubmissionField
                                    label="Kategoria prawa jazdy"
                                    value={post.licenseCategory}
                                />
                                <SubmissionField
                                    label="Aktualność treści"
                                    value={post.contentFreshnessStatusLabel}
                                />
                                <SubmissionField
                                    label="Notatka o aktualności"
                                    value={post.contentFreshnessNote}
                                />
                                <SubmissionField
                                    label="Ostatnia weryfikacja treści"
                                    value={
                                        post.contentLastReviewedAt
                                            ? formatDate(
                                                  post.contentLastReviewedAt,
                                              )
                                            : null
                                    }
                                />
                                <SubmissionField
                                    label="Typ materiału"
                                    value={post.materialTypeLabel}
                                />
                                <SubmissionField
                                    label="Temat nauki"
                                    value={post.learningCategoryLabel}
                                />
                                <SubmissionField
                                    label="Etap kursu"
                                    value={post.courseStageLabel}
                                />
                                <SubmissionField
                                    label="Poziom materiału"
                                    value={post.materialDifficultyLevelLabel}
                                />
                                <SubmissionField
                                    label="Czas przerobienia"
                                    value={
                                        post.estimatedLearningMinutes
                                            ? `${post.estimatedLearningMinutes} min`
                                            : null
                                    }
                                />
                                <SubmissionField
                                    label="Cel materiału"
                                    value={post.learningGoal}
                                />
                                <SubmissionField
                                    label="Polecaj po problemie"
                                    value={post.recommendedAfterProblem}
                                />
                                <SubmissionField
                                    label="Dostępność"
                                    value={priceSummary}
                                />
                                <SubmissionField
                                    label="Oznaczenie komercyjne"
                                    value={post.commercialLabelLabel}
                                />
                                <SubmissionField
                                    label="Rola autora"
                                    value={post.authorRole}
                                />
                                <SubmissionField
                                    label="Miasto autora"
                                    value={post.authorCity}
                                />
                                <SubmissionField
                                    label="Szkoła autora"
                                    value={post.authorSchoolName}
                                />
                                <SubmissionField
                                    label="Weryfikacja autora"
                                    value={post.authorVerificationStatusLabel}
                                />
                                <SubmissionField
                                    label="Typ pracy"
                                    value={post.jobOfferTypeLabel}
                                />
                                <SubmissionField
                                    label="Typ umowy"
                                    value={post.jobContractTypeLabel}
                                />
                                <SubmissionField
                                    label="Tryb pracy"
                                    value={post.jobWorkModeLabel}
                                />
                                <SubmissionField
                                    label="System pracy"
                                    value={post.jobWorkSystem}
                                />
                                <SubmissionField
                                    label="Doświadczenie"
                                    value={post.jobExperienceLevelLabel}
                                />
                                <SubmissionField
                                    label="Wynagrodzenie"
                                    value={post.jobSalary}
                                />
                                <SubmissionField
                                    label="Widełki liczbowe"
                                    value={salaryRange}
                                />
                                <SubmissionField
                                    label="Termin aplikowania"
                                    value={applicationDeadline}
                                />
                                <SubmissionField
                                    label="Zdalna rekrutacja"
                                    value={remoteRecruitment}
                                />
                                <SubmissionField
                                    label="E-mail kontaktowy"
                                    value={post.contactEmail}
                                />
                                <SubmissionField
                                    label="Telefon kontaktowy"
                                    value={post.contactPhone}
                                />
                            </div>

                            <div className="flex flex-wrap gap-2">
                                {post.externalUrl && (
                                    <Button asChild size="sm">
                                        <a
                                            href={post.externalUrl}
                                            target="_blank"
                                            rel="noreferrer"
                                        >
                                            Otwórz link zewnętrzny
                                            <ExternalLink
                                                className="size-4 shrink-0"
                                                aria-hidden="true"
                                            />
                                        </a>
                                    </Button>
                                )}

                                {post.purchaseUrl && (
                                    <Button asChild size="sm" variant="outline">
                                        <a
                                            href={post.purchaseUrl}
                                            target="_blank"
                                            rel="noreferrer"
                                        >
                                            Otwórz link zakupu
                                            <ExternalLink
                                                className="size-4 shrink-0"
                                                aria-hidden="true"
                                            />
                                        </a>
                                    </Button>
                                )}

                                {post.authorUrl && (
                                    <Button asChild size="sm" variant="outline">
                                        <a
                                            href={post.authorUrl}
                                            target="_blank"
                                            rel="noreferrer"
                                        >
                                            Otwórz profil autora
                                            <ExternalLink
                                                className="size-4 shrink-0"
                                                aria-hidden="true"
                                            />
                                        </a>
                                    </Button>
                                )}

                                {post.employerWebsiteUrl && (
                                    <Button asChild size="sm" variant="outline">
                                        <a
                                            href={post.employerWebsiteUrl}
                                            target="_blank"
                                            rel="noreferrer"
                                        >
                                            Otwórz stronę firmy
                                            <ExternalLink
                                                className="size-4 shrink-0"
                                                aria-hidden="true"
                                            />
                                        </a>
                                    </Button>
                                )}
                            </div>

                            {post.practiceTasks && (
                                <div className="space-y-2 rounded-lg border p-4 text-sm">
                                    <h3 className="font-bold">
                                        Zadania po materiale
                                    </h3>
                                    <p className="text-muted-foreground leading-6 whitespace-pre-line">
                                        {post.practiceTasks}
                                    </p>
                                </div>
                            )}

                            {post.authorBio && (
                                <div className="space-y-2 rounded-lg border p-4 text-sm">
                                    <h3 className="font-bold">Opis autora</h3>
                                    <p className="text-muted-foreground leading-6 whitespace-pre-line">
                                        {post.authorBio}
                                    </p>
                                </div>
                            )}

                            {post.employerDescription && (
                                <div className="space-y-2 rounded-lg border p-4 text-sm">
                                    <h3 className="font-bold">Opis firmy</h3>
                                    <p className="text-muted-foreground leading-6 whitespace-pre-line">
                                        {post.employerDescription}
                                    </p>
                                </div>
                            )}

                            {post.jobBenefits && (
                                <div className="space-y-2 rounded-lg border p-4 text-sm">
                                    <h3 className="font-bold">Benefity</h3>
                                    <p className="text-muted-foreground leading-6 whitespace-pre-line">
                                        {post.jobBenefits}
                                    </p>
                                </div>
                            )}

                            {(post.jobRequirements ||
                                post.jobResponsibilities) && (
                                <div className="grid gap-4 lg:grid-cols-2">
                                    {post.jobRequirements && (
                                        <div className="space-y-2 rounded-lg border p-4 text-sm">
                                            <h3 className="font-bold">
                                                Wymagania
                                            </h3>
                                            <p className="text-muted-foreground leading-6 whitespace-pre-line">
                                                {post.jobRequirements}
                                            </p>
                                        </div>
                                    )}
                                    {post.jobResponsibilities && (
                                        <div className="space-y-2 rounded-lg border p-4 text-sm">
                                            <h3 className="font-bold">
                                                Obowiązki
                                            </h3>
                                            <p className="text-muted-foreground leading-6 whitespace-pre-line">
                                                {post.jobResponsibilities}
                                            </p>
                                        </div>
                                    )}
                                </div>
                            )}

                            <Separator />

                            <div className="grid gap-4 xl:grid-cols-3">
                                <SubmissionModerationActionForm
                                    postUuid={post.uuid}
                                    action="PUBLISH"
                                    label="Opublikuj wpis"
                                    description={PUBLISH_SUBMISSION_DESCRIPTION}
                                    icon={CheckCircle2}
                                    variant="default"
                                />
                                <SubmissionModerationActionForm
                                    postUuid={post.uuid}
                                    action="REQUEST_CHANGES"
                                    label="Poproś o poprawki"
                                    description={
                                        REQUEST_CHANGES_SUBMISSION_DESCRIPTION
                                    }
                                    icon={PencilLine}
                                    variant="outline"
                                    requiresNote
                                />
                                <SubmissionModerationActionForm
                                    postUuid={post.uuid}
                                    action="REJECT"
                                    label="Odrzuć zgłoszenie"
                                    description={REJECT_SUBMISSION_DESCRIPTION}
                                    icon={ArchiveX}
                                    variant="destructive"
                                    requiresRejectionReason
                                />
                            </div>
                        </CardContent>
                    </Card>
                );
            })}
        </div>
    );
};
