import Link from 'next/link';

import { FileCheck2, Printer } from 'lucide-react';

import {
    DetailSectionCard,
    DetailSectionTitle,
} from '@/components/DetailSectionCard';
import { EmptyState } from '@/components/EmptyState';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import { formatPracticeHours } from '@/lib/formatters/number';
import type { EnrollmentDocumentationCardResponse } from '@/lib/lesson/schemas/documentation-export';
import { schoolRoutes } from '@/lib/routes';
import { isForbidden, type Forbidden } from '@/server';

import { AreaDenialState } from '../../shared/components/AreaDenialState';
import { getDocumentationCardBadges } from '../[courseuuid]/dokumentacja/wydruk/enrollment-documentation-card-helpers';

const PREVIEW_ISSUE_LIMIT = 3;

// Access is decided by the backend, gated at the enrollment level: teaching this
// student means the full aggregate, so a 403 renders as a refusal rather
// than as an empty state.

export const StudentDocumentationCard = ({
    schoolSlug,
    courseUuid,
    card,
}: {
    schoolSlug: string;
    courseUuid: string;
    card: EnrollmentDocumentationCardResponse | Forbidden | null;
}) => {
    if (isForbidden(card)) {
        return (
            <DetailSectionCard
                header={
                    <DetailSectionTitle>
                        Dokumentacja szkolenia
                    </DetailSectionTitle>
                }
            >
                <AreaDenialState
                    variant="inline"
                    titleAs="h3"
                    denied="action:view_lesson_documentation"
                />
            </DetailSectionCard>
        );
    }

    if (!card) {
        return (
            <DetailSectionCard
                header={
                    <DetailSectionTitle>
                        Dokumentacja szkolenia
                    </DetailSectionTitle>
                }
            >
                <EmptyState
                    icon={FileCheck2}
                    title="Brak zapisu dokumentacji"
                    description="Karta zbiorcza powstaje wraz z pierwszymi udokumentowanymi jazdami kursu."
                    variant="inline"
                />
            </DetailSectionCard>
        );
    }

    const badges = getDocumentationCardBadges(
        card.completeness.status,
        card.totals.practiceHoursReconciled,
    );
    const issues = card.completeness.issues;
    const previewIssues = issues.slice(0, PREVIEW_ISSUE_LIMIT);
    const moreIssues = issues.length - previewIssues.length;
    const printHref = `${schoolRoutes.student.format({ schoolSlug, courseUuid })}/dokumentacja/wydruk`;

    return (
        <DetailSectionCard
            header={
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <DetailSectionTitle>
                        Dokumentacja szkolenia
                    </DetailSectionTitle>
                    <div className="flex flex-wrap gap-2">
                        {badges.map((badge) => (
                            <Badge key={badge.label} variant={badge.variant}>
                                {badge.label}
                            </Badge>
                        ))}
                    </div>
                </div>
            }
        >
            <p className="text-muted-foreground text-sm">
                Udokumentowane wpisy:{' '}
                <span className="text-foreground font-bold tabular-nums">
                    {card.totals.entryCount}
                </span>
                {' · '}braki:{' '}
                <span className="text-foreground font-bold tabular-nums">
                    {issues.length}
                </span>
            </p>

            {!card.totals.practiceHoursReconciled && (
                <p className="text-sm">
                    Wpisy oficjalne:{' '}
                    {formatPracticeHours(card.totals.totalPracticeUnits)}
                    {card.course.practiceDone != null &&
                        `, licznik kursu: ${formatPracticeHours(card.course.practiceDone)}`}{' '}
                    <Link
                        href={printHref}
                        className="focus-visible:focus-ring text-primary-text rounded-md font-bold"
                    >
                        Sprawdź braki na podglądzie karty
                    </Link>
                </p>
            )}

            {previewIssues.length > 0 && (
                <ul className="text-muted-foreground space-y-1 text-sm">
                    {previewIssues.map((issue) => (
                        <li key={`${issue.code}-${issue.recordId}`}>
                            {issue.message}
                        </li>
                    ))}
                    {moreIssues > 0 && (
                        <li className="font-bold">
                            +{moreIssues} kolejnych braków, pełna lista na
                            podglądzie wydruku
                        </li>
                    )}
                </ul>
            )}

            <Button asChild variant="outline" size="sm" icon={Printer}>
                <Link href={printHref}>Podgląd i wydruk karty</Link>
            </Button>
        </DetailSectionCard>
    );
};
