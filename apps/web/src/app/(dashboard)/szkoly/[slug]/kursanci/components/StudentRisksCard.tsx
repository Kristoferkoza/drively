import Link from 'next/link';

import { CheckCircle2 } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { COURSE_READINESS_DOCUMENTS_ANCHOR } from '@/components/course-readiness/readiness-card/CourseReadinessDocuments';
import { Badge, type BadgeVariant } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { cn } from '@/lib/cn';
import { schoolRoutes } from '@/lib/routes/schools';
import { safeGet } from '@/utils/safe-get';

import { STUDENT_INSTALLMENTS_ANCHOR } from '../lib/constants';
import type { StudentRisk } from '../lib/schemas';
import { STUDENT_COURSE_PAYMENTS_ANCHOR } from './StudentCoursePaymentsCard';
import { STUDENT_INSTRUCTOR_PROPOSALS_ANCHOR } from './StudentInstructorProposalList';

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

// A risk with a block of its own on the tab lands on that block.
const riskCodeAnchors: Partial<Record<string, string>> = {
    INSTRUCTOR_PROPOSAL_PENDING: STUDENT_INSTRUCTOR_PROPOSALS_ANCHOR,
    PAYMENT_OVERDUE: STUDENT_INSTALLMENTS_ANCHOR,
    PAYMENT_MISSING: STUDENT_COURSE_PAYMENTS_ANCHOR,
};

// Formalities is a long tab. Landing on it and leaving the reader to hunt for
// the block that answers the risk they just clicked is half an answer, so a
// missing document jumps to the list of missing documents.
const riskCategoryAnchors: Partial<Record<StudentRisk['category'], string>> = {
    DOCUMENT: COURSE_READINESS_DOCUMENTS_ANCHOR,
};

const getRiskAnchor = (risk: StudentRisk) => {
    const anchor =
        safeGet(riskCodeAnchors, risk.code) ??
        riskCategoryAnchors[risk.category];
    return anchor ? `#${anchor}` : '';
};

/** Marker, finding and one call to action naming the effect: what stops this student today. */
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
                                            )}${getRiskAnchor(risk)}`}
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
