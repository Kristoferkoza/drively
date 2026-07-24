import Link from 'next/link';

import { FileCheck2, Printer } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { ForbiddenState } from '@/components/ForbiddenState';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import type { EnrollmentDocumentationCardResponse } from '@/lib/lesson/documentation-schemas';
import { schoolRoutes } from '@/lib/routes';
import { isForbidden, type Forbidden } from '@/server';

// L26-DOC-05 s1 (DOC-004): dokumentacja szkolenia wchodzi na kartę kursanta —
// stan kompletności, braki i wejście do podglądu wydruku (dotąd trasa wydruku
// była nieosiągalna z UI). Dostęp rozstrzyga backend: bramka na poziomie
// zapisu (uczysz tego kursanta → pełny agregat; decyzja właściciela
// 2026-07-20), więc 403 renderuje się jako ForbiddenState, nie pustka.
const COMPLETENESS_BADGE = {
    ready: { label: 'Gotowa', variant: 'success' },
    warning: { label: 'Z ostrzeżeniami', variant: 'warning' },
    blocked: { label: 'Niekompletna', variant: 'destructive' },
} as const;

const PREVIEW_ISSUE_LIMIT = 3;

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
            <div className="bg-card space-y-3 rounded-sm border p-4">
                <h2 className="font-heading text-sm font-bold">
                    Dokumentacja szkolenia
                </h2>
                <ForbiddenState
                    variant="inline"
                    titleAs="h3"
                    description="Kartę zbiorczą widzą instruktorzy prowadzący jazdy tego kursanta oraz biuro. Jeśli jej potrzebujesz, poproś o uprawnienia do dokumentacji."
                />
            </div>
        );
    }

    if (!card) {
        return (
            <div className="bg-card space-y-3 rounded-sm border p-4">
                <h2 className="font-heading text-sm font-bold">
                    Dokumentacja szkolenia
                </h2>
                <EmptyState
                    icon={FileCheck2}
                    title="Brak zapisu dokumentacji"
                    description="Karta zbiorcza powstaje wraz z pierwszymi udokumentowanymi jazdami kursu."
                    variant="inline"
                />
            </div>
        );
    }

    const completeness = COMPLETENESS_BADGE[card.completeness.status];
    const issues = card.completeness.issues;
    const previewIssues = issues.slice(0, PREVIEW_ISSUE_LIMIT);
    const moreIssues = issues.length - previewIssues.length;

    return (
        <div className="bg-card space-y-3 rounded-sm border p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-heading text-sm font-bold">
                    Dokumentacja szkolenia
                </h2>
                <Badge variant={completeness.variant}>
                    {completeness.label}
                </Badge>
            </div>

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

            {previewIssues.length > 0 && (
                <ul className="text-muted-foreground space-y-1 text-sm">
                    {previewIssues.map((issue) => (
                        <li key={`${issue.code}-${issue.recordId}`}>
                            {issue.message}
                        </li>
                    ))}
                    {moreIssues > 0 && (
                        <li className="font-bold">
                            +{moreIssues} kolejnych braków — pełna lista na
                            podglądzie wydruku
                        </li>
                    )}
                </ul>
            )}

            <Button asChild variant="outline" size="sm">
                <Link
                    href={`${schoolRoutes.student.format({ schoolSlug, courseUuid })}/dokumentacja/wydruk`}
                >
                    <Printer className="size-4 shrink-0" aria-hidden="true" />
                    Podgląd i wydruk karty
                </Link>
            </Button>
        </div>
    );
};
