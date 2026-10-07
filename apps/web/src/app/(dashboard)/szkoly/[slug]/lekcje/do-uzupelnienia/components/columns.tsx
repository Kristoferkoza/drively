import Link from 'next/link';

import { formatDistance } from 'date-fns';
import { pl } from 'date-fns/locale';
import { AlertTriangle, UserRound } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { createColumn } from '@/components/static-table';
import { DateTime } from '@/components/time/DateTime';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import type {
    LessonDocumentationDueLevel,
    LessonDocumentationOutstandingItem,
} from '@/lib/lesson/schemas/documentation';
import { schoolRoutes } from '@/lib/routes';

import { LessonDocumentationDialog } from '../../nadchodzace/components/LessonDocumentationDialog';
import { dueLevelLabel } from '../lib/due-level-label';

const DueLevelBadge = ({ level }: { level: LessonDocumentationDueLevel }) => {
    if (level === 'manager_escalation') {
        return <Badge variant="destructive">{dueLevelLabel(level)}</Badge>;
    }
    if (level === 'instructor_overdue') {
        return <Badge variant="warning">{dueLevelLabel(level)}</Badge>;
    }
    return <Badge variant="default">{dueLevelLabel(level)}</Badge>;
};

interface OutstandingDocsColumnsParams {
    schoolSlug: string;
}

export const getOutstandingDocsColumns = ({
    schoolSlug,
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
        header: 'Czeka',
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
                <Button asChild variant="outline" size="xs">
                    <Link
                        href={schoolRoutes.lessonDocumentation.format({
                            schoolSlug,
                            lessonUuid: item.lessonUuid,
                        })}
                        aria-label={`Historia i korekty dokumentacji: ${item.studentName}`}
                    >
                        Historia
                    </Link>
                </Button>
            </div>
        ),
        width: 'fit',
        role: 'action',
    }),
];
