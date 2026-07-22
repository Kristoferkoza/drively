import type { SearchParams } from 'nuqs/server';

import { getLicenseCategories } from '@/lib/category/api';
import { privatePageMetadata } from '@/lib/seo/metadata';

import { getSchoolAccessOrNotFound } from '../../lib/access';
import { StudentsAreaShell } from '../components/StudentsAreaShell';
import { DocumentsSection } from './components/DocumentsSection';
import { DocumentsSummaryCards } from './components/DocumentsSummaryCards';
import { getSchoolCourseDocuments } from './lib/api';
import { loadSchoolDocumentsSearchParams } from './lib/searchParams';

export const metadata = privatePageMetadata(
    'Dokumenty kursantów',
    'Kontroluj dokumenty kursantów i formalności wymagane do prowadzenia kursu.',
);
const DocumentsPage = async ({
    params,
    searchParams,
}: {
    params: Promise<{ uuid: string }>;
    searchParams: Promise<SearchParams>;
}) => {
    const { uuid } = await params;
    const { szukaj, kategoria, typ, status, limit, offset } =
        await loadSchoolDocumentsSearchParams(searchParams);

    const access = await getSchoolAccessOrNotFound(uuid, {
        requireCapabilitiesAny: ['documents:view'],
    });

    const [documents, categories] = await Promise.all([
        getSchoolCourseDocuments(uuid, {
            search: szukaj,
            category: kategoria,
            type: typ,
            status,
            limit,
            offset,
        }),
        getLicenseCategories(),
    ]);

    return (
        <StudentsAreaShell schoolDetails={access.schoolDetails}>
            <DocumentsSummaryCards documents={documents} />
            <DocumentsSection
                schoolUuid={uuid}
                documents={documents}
                canManageDocuments={access.canManageDocuments}
                categories={categories}
            />
        </StudentsAreaShell>
    );
};

export default DocumentsPage;
