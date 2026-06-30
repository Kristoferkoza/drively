import type { SearchParams } from 'nuqs/server';

import { getSchoolAccessOrNotFound } from '../../lib/access';
import { fetchOutstandingDocumentation } from '../lib/api';
import { loadOutstandingDocsSearchParams } from '../lib/searchParams';
import { OutstandingDocsTable } from './components/OutstandingDocsTable';

interface OutstandingDocsPageProps {
    params: Promise<{ uuid: string }>;
    searchParams: Promise<SearchParams>;
}

export default async function OutstandingDocsPage({
    params,
    searchParams,
}: OutstandingDocsPageProps) {
    const [{ uuid }, pagination] = await Promise.all([
        params,
        loadOutstandingDocsSearchParams(searchParams),
    ]);

    await getSchoolAccessOrNotFound(uuid, {
        requireGroupsAny: ['lessonView'],
    });

    const response = await fetchOutstandingDocumentation(uuid, {
        instructor: pagination.instructor,
        limit: pagination.limit,
        offset: pagination.offset,
    });

    return <OutstandingDocsTable schoolUuid={uuid} items={response.results} />;
}
