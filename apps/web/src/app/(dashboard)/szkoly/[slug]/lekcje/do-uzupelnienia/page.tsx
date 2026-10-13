import type { SearchParams } from 'nuqs/server';

import { privatePageMetadata } from '@/lib/seo/metadata';

import {
    getSchoolAccessOrForbidden,
    isSchoolAreaDenied,
} from '../../lib/access';
import { getSchoolLessonSchedulingOptions } from '../../lib/api/school';
import { SchoolAreaForbidden } from '../../shared/components/SchoolAreaForbidden';
import { fetchOutstandingDocumentation } from '../lib/api';
import { loadOutstandingDocsSearchParams } from '../lib/searchParams';
import { OutstandingDocsTable } from './components/OutstandingDocsTable';

export const metadata = privatePageMetadata(
    'Jazdy do uzupełnienia',
    'Znajdź jazdy wymagające uzupełnienia dokumentacji lub potwierdzenia.',
);
interface OutstandingDocsPageProps {
    params: Promise<{ slug: string }>;
    searchParams: Promise<SearchParams>;
}

const OutstandingDocsPage = async ({
    params,
    searchParams,
}: OutstandingDocsPageProps) => {
    const [{ slug }, pagination] = await Promise.all([
        params,
        loadOutstandingDocsSearchParams(searchParams),
    ]);

    const access = await getSchoolAccessOrForbidden(slug, {
        requireCapabilitiesAny: ['action:view_lesson_documentation'],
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

    const [response, schedulingOptions] = await Promise.all([
        fetchOutstandingDocumentation(slug, {
            instructor: pagination.instruktor,
            dueLevel: pagination.stan,
            limit: pagination.limit,
            offset: pagination.offset,
        }),
        getSchoolLessonSchedulingOptions(slug),
    ]);

    return (
        <OutstandingDocsTable
            schoolSlug={slug}
            items={response.results}
            totalCount={response.count}
            instructors={schedulingOptions?.instructors ?? []}
            canViewHistory={access.canViewLessonDocumentationAuditLog}
        />
    );
};

export default OutstandingDocsPage;
