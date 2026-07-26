import { notFound } from 'next/navigation';

import { privatePageMetadata } from '@/lib/seo/metadata';
import { query } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import { canAccessStudentOperations } from '../../_shared/lib/schoolAreaNavigation';
import { getSchoolAccessOrNotFound } from '../../lib/access';
import { OfficeTasksBoard } from './OfficeTasksBoard';
import { rawOfficeTaskListSchema } from './office-task-schemas';

export const metadata = privatePageMetadata(
    'Zadania biura',
    'Sprawy, o których trzeba pamiętać, a których skrzynka operacyjna nie wyliczy z danych.',
);

const SchoolOfficeTasksPage = async ({
    params,
}: {
    params: Promise<{ slug: string }>;
}) => {
    const { slug } = await params;
    const { schoolDetails } = await getSchoolAccessOrNotFound(slug, {
        requireCapabilitiesAny: ['students:view'],
    });
    if (!canAccessStudentOperations(schoolDetails)) notFound();

    const tasks = await query(
        schoolsApiPaths.membershipOfficeTasks.format({ schoolSlug: slug }),
        rawOfficeTaskListSchema,
        { nullableStatuses: [401, 403, 404] },
    );
    if (!tasks) notFound();

    return <OfficeTasksBoard tasks={tasks} schoolSlug={slug} />;
};

export default SchoolOfficeTasksPage;
