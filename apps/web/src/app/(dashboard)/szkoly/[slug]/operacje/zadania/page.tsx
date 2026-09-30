import { notFound } from 'next/navigation';

import { privatePageMetadata } from '@/lib/seo/metadata';
import { query } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import { getStudentOperationsAccess } from '../../lib/student-operations-access';
import { OfficeTasksBoard } from './OfficeTasksBoard';
import { rawOfficeTaskListSchema } from './office-task-schemas';

export const metadata = privatePageMetadata(
    'Zadania biura',
    'Sprawy, o których trzeba pamiętać, a których skrzynka operacyjna nie wyliczy z danych.',
);

const SchoolOfficeTasksPage = async ({
    params,
    searchParams,
}: {
    params: Promise<{ slug: string }>;
    searchParams: Promise<{ zrobione?: string }>;
}) => {
    const { slug } = await params;
    const { zrobione } = await searchParams;
    const showDone = zrobione === '1';
    const { access, denial } = await getStudentOperationsAccess(
        slug,
        'tab:operations:tasks',
    );
    if (!access) return denial;
    const { schoolDetails } = access;

    const tasks = await query(
        schoolsApiPaths.membershipOfficeTasks.format({ schoolSlug: slug }),
        rawOfficeTaskListSchema,
        {
            nullableStatuses: [403, 404],
            params: showDone ? { includeDone: '1' } : undefined,
        },
    );
    if (!tasks) notFound();

    return (
        <OfficeTasksBoard
            tasks={tasks}
            schoolSlug={slug}
            showDone={showDone}
            branchChoices={schoolDetails.branchChoices}
        />
    );
};

export default SchoolOfficeTasksPage;
