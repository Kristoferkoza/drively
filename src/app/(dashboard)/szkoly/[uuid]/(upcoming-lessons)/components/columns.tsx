import { createDateColumn, createDetailsColumn } from '@/components/columns';
import { createColumn } from '@/components/static-table';

import type { UpcomingLesson } from '../lib/schemas';

export const upcomingLessonsPreviewColumns = [
    createColumn<UpcomingLesson, string>({
        accessorKey: 'studentFullName',
        header: 'Kursant',
    }),
    createDateColumn<UpcomingLesson>('datetime', 'Termin lekcji'),
    createColumn<UpcomingLesson, string>({
        accessorFn: ({ duration }) => `${duration} min.`,
        header: 'Długość',
    }),
    createColumn<UpcomingLesson, string>({
        accessorKey: 'category',
        header: 'Kategoria',
    }),
    createDetailsColumn<UpcomingLesson>(
        (row) => `/szkoly/${row.schoolUuid}/lekcje/${row.uuid}`,
    ),
];
