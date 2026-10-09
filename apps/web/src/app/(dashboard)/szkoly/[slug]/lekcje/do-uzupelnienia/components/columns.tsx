import Link from 'next/link';

import { formatDistance } from 'date-fns';
import { pl } from 'date-fns/locale';
import { AlertTriangle, UserRound } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { createColumn } from '@/components/static-table';
import { DateTime } from '@/components/time/DateTime';
import { Badge, type BadgeVariant } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import type {
    LessonDocumentationDueLevel,
    LessonDocumentationOutstandingItem,
} from '@/lib/lesson/schemas/documentation';
import { schoolRoutes } from '@/lib/routes';
import { safeGet } from '@/utils/safe-get';

import { withLessonReturn } from '../../lib/lesson-return';
import { LessonDocumentationDialog } from '../../nadchodzace/components/LessonDocumentationDialog';
import { dueLevelLabel } from '../lib/due-level-label';

// The instructor's lateness is the warning; a card waiting for the learner is not theirs.
const DUE_LEVEL_VARIANT: Record<
    NonNullable<LessonDocumentationDueLevel>,
    BadgeVariant
> = {
    instructor_overdue: 'warning',
    student_signature: 'pending',
    manager_escalation: 'destructive',
};

const DueLevelBadge = ({ level }: { level: LessonDocumentationDueLevel }) => (
    <Badge
        variant={
            level === null
                ? 'default'
                : (safeGet(DUE_LEVEL_VARIANT, level) ?? 'default')
        }
    >
        {dueLevelLabel(level)}
    </Badge>
);

const WAITING_ON_LABEL: Record<
    LessonDocumentationOutstandingItem['waitingOn'],
    string
> = {
    instructor: 'Instruktor',
    student: 'Kursant',
};

interface OutstandingDocsColumnsParams {
    schoolSlug: string;
    returnHref: string;
    canViewHistory: boolean;
}

export const getOutstandingDocsColumns = ({
    schoolSlug,
    returnHref,
    canViewHistory,
}: OutstandingDocsColumnsParams) => [
    createColumn<LessonDocumentationOutstandingItem>({
        header: 'Kursant',
        cell: (item) => <span className="font-bold">{item.studentName}</span>,
    }),
    createColumn<LessonDocumentationOutstandingItem>({
        header: 'Instruktor',
        cell: (item) => item.instructorName,
    }),
    createColumn<LessonDocumentationOutstandingItem>({
        header: 'Data lekcji',
        cell: (item) => <DateTime date={item.lessonDate} format="date" />,
    }),
    createColumn<LessonDocumentationOutstandingItem>({
        header: 'Od jazdy',
        cell: (item) =>
            item.dueLevel !== null ? (
                <IconText icon={AlertTriangle} size="xs">
                    {formatDistance(item.endedAt, new Date(), { locale: pl })}
                </IconText>
            ) : (
                <span className="text-muted-foreground">
                    <span aria-hidden="true">-</span>
                    <span className="sr-only">brak</span>
                </span>
            ),
    }),
    createColumn<LessonDocumentationOutstandingItem>({
        header: 'Czeka na',
        cell: (item) => safeGet(WAITING_ON_LABEL, item.waitingOn),
    }),
    createColumn<LessonDocumentationOutstandingItem>({
        header: 'Stan',
        cell: (item) => <DueLevelBadge level={item.dueLevel} />,
    }),
    createColumn<LessonDocumentationOutstandingItem>({
        header: 'Akcje',
        headerClassName: 'w-0 text-right',
        cellClassName: 'text-right',
        cell: (item) => (
            <div className="flex flex-wrap items-center justify-end gap-1">
                {/* Links to the student card's documentation tab; lessons from the hour balance have
                    no enrollment, so the link is sometimes absent. */}
                {item.enrollmentUuid && (
                    <Button
                        asChild
                        size="xs"
                        variant="outline"
                        icon={UserRound}
                    >
                        <Link
                            href={schoolRoutes.studentTab.format({
                                schoolSlug,
                                courseUuid: item.enrollmentUuid,
                                tab: 'lekcje',
                            })}
                            aria-label={`Karta kursanta: ${item.studentName}`}
                        >
                            Kursant
                        </Link>
                    </Button>
                )}
                <LessonDocumentationDialog
                    schoolSlug={schoolSlug}
                    lessonUuid={item.lessonUuid}
                />
                {canViewHistory && (
                    <Button asChild variant="outline" size="xs">
                        <Link
                            href={withLessonReturn(
                                schoolRoutes.lessonDocumentation.format({
                                    schoolSlug,
                                    lessonUuid: item.lessonUuid,
                                }),
                                returnHref,
                            )}
                            aria-label={`Historia i korekty dokumentacji: ${item.studentName}`}
                        >
                            Historia
                        </Link>
                    </Button>
                )}
            </div>
        ),
        width: 'fit',
        role: 'action',
    }),
];
