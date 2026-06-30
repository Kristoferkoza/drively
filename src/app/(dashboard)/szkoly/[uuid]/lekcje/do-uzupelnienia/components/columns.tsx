import { formatDistance } from 'date-fns';
import { pl } from 'date-fns/locale';
import { AlertTriangle } from 'lucide-react';

import { IconText } from '@/components/IconText';
import { createColumn } from '@/components/static-table';
import { DateTime } from '@/components/time/DateTime';
import { Badge } from '@/components/ui/badge';

import type {
    LessonDocumentationDueLevel,
    LessonDocumentationOutstandingItem,
} from '@/lib/lesson/documentation-schemas';

import { LessonDocumentationDialog } from '../../nadchodzace/components/LessonDocumentationDialog';
import { dueLevelLabel } from '../lib/dueLevelLabel';

export { dueLevelLabel };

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
    schoolUuid: string;
}

export const getOutstandingDocsColumns = ({
    schoolUuid,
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
            ) : null,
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
            <LessonDocumentationDialog
                schoolUuid={schoolUuid}
                lessonUuid={item.lessonUuid}
            />
        ),
        width: 'fit',
    }),
];
