import { notFound } from 'next/navigation';

import { privatePageMetadata } from '@/lib/seo/metadata';
import { query } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import {
    getSchoolAccessOrForbidden,
    isSchoolAreaDenied,
} from '../../lib/access';
import { SchoolAreaForbidden } from '../../shared/components/SchoolAreaForbidden';
import { canAccessStudentOperations } from '../../shared/lib/school-area-navigation';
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
    const access = await getSchoolAccessOrForbidden(slug, {
        requireCapabilitiesAny: ['students:view'],
    });
    if (isSchoolAreaDenied(access)) {
        return (
            <SchoolAreaForbidden
                titleAs="h2"
                schoolSlug={slug}
                denied={access.requirement}
            />
        );
    }
    const { schoolDetails } = access;
    if (!canAccessStudentOperations(schoolDetails)) {
        return (
            <SchoolAreaForbidden
                titleAs="h2"
                schoolSlug={slug}
                denied="tab:operations:tasks"
            />
        );
    }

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
