import type { SearchParams } from 'nuqs/server';

import { getLicenseCategories } from '@/lib/category/api';
import { privatePageMetadata } from '@/lib/seo/metadata';

import {
    getSchoolAccessOrForbidden,
    isSchoolAreaDenied,
} from '../../lib/access';
import { SchoolAreaForbidden } from '../../shared/components/SchoolAreaForbidden';
import { StudentsAreaShell } from '../components/StudentsAreaShell';
import { DocumentsSection } from './components/DocumentsSection';
import { DocumentsSummaryCards } from './components/DocumentsSummaryCards';
import { getSchoolCourseDocuments } from './lib/api';
import { toDocumentStateFilter } from './lib/document-states';
import { loadSchoolDocumentsSearchParams } from './lib/searchParams';

export const metadata = privatePageMetadata(
    'Dokumenty kursantów',
    'Kontroluj dokumenty kursantów i formalności wymagane do prowadzenia kursu.',
);
const DocumentsPage = async ({
    params,
    searchParams,
}: {
    params: Promise<{ slug: string }>;
    searchParams: Promise<SearchParams>;
}) => {
    const { slug } = await params;
    const { szukaj, kategoria, typ, status, stan, limit, offset } =
        await loadSchoolDocumentsSearchParams(searchParams);

    const access = await getSchoolAccessOrForbidden(slug, {
        requireCapabilitiesAny: ['documents:view'],
    });
    if (isSchoolAreaDenied(access)) {
        return (
            <SchoolAreaForbidden
                schoolSlug={slug}
                denied={access.requirement}
            />
        );
    }

    const [documents, summary, categories] = await Promise.all([
        getSchoolCourseDocuments(slug, {
            search: szukaj,
            category: kategoria,
            type: typ,
            status,
            state: toDocumentStateFilter(stan),
            limit,
            offset,
        }),
        // Same reasoning as the roster tiles: the summary
        // reads the whole school, not the active filter. `documents.totalCount`
        // stays filtered, it also drives `DocumentsSection`'s pagination.
        getSchoolCourseDocuments(slug, { limit: 1, offset: 0 }),
        getLicenseCategories(),
    ]);

    return (
        <StudentsAreaShell schoolDetails={access.schoolDetails}>
            <DocumentsSummaryCards
                documents={summary}
                schoolSlug={slug}
                activeState={stan}
            />
            <DocumentsSection
                schoolSlug={slug}
                documents={documents}
                canManageDocuments={access.canManageDocuments}
                categories={categories}
                // Read here rather than on the client: re-reading through `nuqs`
                // would be a second copy of the parser config that can drift.
                hasActiveFilters={Boolean(
                    szukaj || kategoria || typ || status || stan,
                )}
            />
        </StudentsAreaShell>
    );
};

export default DocumentsPage;
