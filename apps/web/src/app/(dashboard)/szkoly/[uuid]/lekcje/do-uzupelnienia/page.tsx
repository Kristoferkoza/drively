import type { SearchParams } from 'nuqs/server';

import { privatePageMetadata } from '@/lib/seo/metadata';

import { getSchoolAccessOrNotFound } from '../../lib/access';
import { getSchoolLessonSchedulingOptions } from '../../lib/api';
import { fetchOutstandingDocumentation } from '../lib/api';
import { loadOutstandingDocsSearchParams } from '../lib/searchParams';
import { OutstandingDocsTable } from './components/OutstandingDocsTable';

export const metadata = privatePageMetadata(
    'Jazdy do uzupełnienia',
    'Znajdź lekcje wymagające uzupełnienia dokumentacji lub rozliczenia.',
);
interface OutstandingDocsPageProps {
    params: Promise<{ uuid: string }>;
    searchParams: Promise<SearchParams>;
}

const OutstandingDocsPage = async ({
    params,
    searchParams,
}: OutstandingDocsPageProps) => {
    const [{ uuid }, pagination] = await Promise.all([
        params,
        loadOutstandingDocsSearchParams(searchParams),
    ]);

    await getSchoolAccessOrNotFound(uuid, {
        requireCapabilitiesAny: ['action:view_lesson_documentation'],
    });

    const [response, schedulingOptions] = await Promise.all([
        fetchOutstandingDocumentation(uuid, {
            instructor: pagination.instruktor,
            limit: pagination.limit,
            offset: pagination.offset,
        }),
        getSchoolLessonSchedulingOptions(uuid),
    ]);

    return (
        <OutstandingDocsTable
            schoolUuid={uuid}
            items={response.results}
            totalCount={response.count}
            instructors={schedulingOptions?.instructors ?? []}
        />
    );
};

export default OutstandingDocsPage;
