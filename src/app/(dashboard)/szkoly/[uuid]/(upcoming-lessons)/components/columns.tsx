import { createDetailsColumn } from '@/components/columns';
import { createColumn } from '@/components/static-table';

import type { UpcomingLesson } from '../lib/schemas';

export const upcomingLessonsPreviewColumns = [
    createColumn<UpcomingLesson, string>({
        accessorKey: 'studentFullName',
        header: 'Kursant',
    }),
    createDetailsColumn<UpcomingLesson>(
        (row) => `/szkoly/${row.schoolUuid}/lekcje/${row.uuid}`,
    ),
];
