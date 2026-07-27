import { notFound } from 'next/navigation';

import { privatePageMetadata } from '@/lib/seo/metadata';
import { query } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import { SchoolAreaForbidden } from '../../_shared/components/SchoolAreaForbidden';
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
    searchParams,
}: {
    params: Promise<{ slug: string }>;
    searchParams: Promise<{ zrobione?: string }>;
}) => {
    const { slug } = await params;
    const { zrobione } = await searchParams;
    const showDone = zrobione === '1';
    const { schoolDetails } = await getSchoolAccessOrNotFound(slug, {
        requireCapabilitiesAny: ['students:view'],
    });
    if (!canAccessStudentOperations(schoolDetails)) {
        return (
            <SchoolAreaForbidden
                schoolSlug={slug}
                title="Zadania biura są poza Twoim zakresem"
                description="To lista spraw prowadzona przez sekretariat. Poproś właściciela o uprawnienie „Kursanci: zarządzanie”, jeśli masz w niej pracować."
            />
        );
    }

    const tasks = await query(
        schoolsApiPaths.membershipOfficeTasks.format({ schoolSlug: slug }),
        rawOfficeTaskListSchema,
        {
            nullableStatuses: [401, 403, 404],
            params: showDone ? { zrobione: '1' } : undefined,
        },
    );
    if (!tasks) notFound();

    return (
        <OfficeTasksBoard tasks={tasks} schoolSlug={slug} showDone={showDone} />
    );
};

export default SchoolOfficeTasksPage;
