import Link from 'next/link';

import { CheckCircle2 } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { COURSE_READINESS_DOCUMENTS_ANCHOR } from '@/components/course-readiness/readiness-card/CourseReadinessDocuments';
import { Badge, type BadgeVariant } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { cn } from '@/lib/cn';
import { schoolRoutes } from '@/lib/routes/schools';

import type { StudentRisk } from '../lib/schemas';

interface StudentRisksCardProps {
    risks: StudentRisk[];
    schoolSlug: string;
    courseUuid: string;
}

const riskSeverityLabels = {
    HIGH: 'Wysokie',
    MEDIUM: 'Średnie',
    LOW: 'Niskie',
} as const satisfies Record<StudentRisk['severity'], string>;

const riskSeverityVariants = {
    HIGH: 'destructive',
    MEDIUM: 'warning',
    LOW: 'pending',
} as const satisfies Record<StudentRisk['severity'], BadgeVariant>;

const riskSeverityMarkers = {
    HIGH: 'bg-red-600',
    MEDIUM: 'bg-yellow-500',
    LOW: 'bg-blue-600',
} as const satisfies Record<StudentRisk['severity'], string>;

const riskCategoryLabels = {
    INSTRUCTOR: 'Instruktor',
    DOCUMENT: 'Dokumenty',
    PAYMENT: 'Płatności',
    LESSON: 'Lekcje',
    EXAM: 'Egzaminy',
} as const satisfies Record<StudentRisk['category'], string>;

// The backend names the action but not the place, so the card resolves the tab
// where that risk is actually closed - the same rule the operations inbox uses.
const riskCategoryTabs = {
    INSTRUCTOR: 'instruktor',
    DOCUMENT: 'formalnosci',
    PAYMENT: 'formalnosci',
    LESSON: 'lekcje',
    EXAM: 'formalnosci',
} as const satisfies Record<StudentRisk['category'], string>;

// Formalities is a long tab. Landing on it and leaving the reader to hunt for
// the block that answers the risk they just clicked is half an answer, so a
// missing document jumps to the list of missing documents.
const riskCategoryAnchors: Partial<Record<StudentRisk['category'], string>> = {
    DOCUMENT: COURSE_READINESS_DOCUMENTS_ANCHOR,
};

/**
 * Risks that block the course, shown above the overview tiles.
 *
 * Each row is a marker, the finding and one call to action that names the
 * effect, so the card reads as "what stops this student today" rather than as
 * another metric panel (design mockup 04-karta-kursanta).
 */
export const StudentRisksCard = ({
    risks,
    schoolSlug,
    courseUuid,
}: StudentRisksCardProps) => (
    // No marker here: the identity card above already carries the one marker
    // this view is allowed, and two of them stop meaning "start reading here".
    <Card variant="summary">
        <CardHeader>
            <CardTitle as="h2">Ryzyka kursanta</CardTitle>
        </CardHeader>
        <CardContent>
            {risks.length > 0 ? (
                <div className="space-y-2">
                    {risks.map((risk) => (
                        <div
                            key={risk.id}
                            className="bg-card flex flex-col gap-3 rounded-none border p-3 text-sm sm:flex-row sm:items-start sm:justify-between"
                        >
                            <div className="flex min-w-0 gap-3">
                                <span
                                    className={cn(
                                        'mt-1 size-2.5 shrink-0 rounded-[2px]',
                                        riskSeverityMarkers[risk.severity],
                                    )}
                                    aria-hidden="true"
                                />
                                <div className="min-w-0 space-y-1">
                                    <p className="font-bold">{risk.title}</p>
                                    <p className="text-muted-foreground text-xs">
                                        {riskCategoryLabels[risk.category]}
                                    </p>
                                    <p className="text-muted-foreground text-xs">
                                        {risk.description}
                                    </p>
                                </div>
                            </div>

                            <div className="flex shrink-0 flex-col items-start gap-2 sm:items-end">
                                <Badge
                                    variant={
                                        riskSeverityVariants[risk.severity]
                                    }
                                    showIcon={false}
                                >
                                    {riskSeverityLabels[risk.severity]}
                                </Badge>
                                {risk.actionLabel && (
                                    <Button
                                        asChild
                                        size="sm"
                                        variant={
                                            risk.severity === 'HIGH'
                                                ? 'default'
                                                : 'outline'
                                        }
                                    >
                                        <Link
                                            href={`${schoolRoutes.studentTab.format(
                                                {
                                                    schoolSlug,
                                                    courseUuid,
                                                    tab: riskCategoryTabs[
                                                        risk.category
                                                    ],
                                                },
                                            )}${
                                                riskCategoryAnchors[
                                                    risk.category
                                                ]
                                                    ? `#${riskCategoryAnchors[risk.category]}`
                                                    : ''
                                            }`}
                                        >
                                            {risk.actionLabel}
                                        </Link>
                                    </Button>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            ) : (
                <EmptyState
                    icon={CheckCircle2}
                    title="Brak wykrytych ryzyk"
                    description="Kursant nie ma aktualnie najważniejszych blokad operacyjnych."
                    variant="inline"
                />
            )}
        </CardContent>
    </Card>
);
