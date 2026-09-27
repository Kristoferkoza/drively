import type { SearchParams } from 'nuqs/server';

import { appendQueryString, schoolRoutes } from '@/lib/routes';
import { privatePageMetadata } from '@/lib/seo/metadata';

import {
    getSchoolAccessOrForbidden,
    isSchoolAreaDenied,
} from '../../lib/access';
import { SchoolAreaForbidden } from '../../shared/components/SchoolAreaForbidden';
import { StudentsAreaShell } from '../components/StudentsAreaShell';
import { getSchoolDocumentBulkExport } from '../lib/api/documents';
import { DocumentExportSection } from './components/DocumentExportSection';
import { loadDocumentExportSearchParams } from './lib/searchParams';

export const metadata = privatePageMetadata(
    'Eksport dokumentów',
    'Zbierz dokumenty końcowe wielu kursów naraz i sprawdź, czego brakuje.',
);

const DocumentExportPage = async ({
    params,
    searchParams,
}: {
    params: Promise<{ slug: string }>;
    searchParams: Promise<SearchParams>;
}) => {
    const { slug } = await params;
    const {
        od,
        do: doDate,
        tylkoGotowe,
        pelny,
    } = await loadDocumentExportSearchParams(searchParams);

    const access = await getSchoolAccessOrForbidden(slug, {
        requireCapabilitiesAny: ['students:view'],
    });
    if (isSchoolAreaDenied(access)) {
        return (
            <SchoolAreaForbidden
                schoolSlug={slug}
                denied={access.requirement}
            />
        );
    }

    // The full list is opt-in: the office sees the count first and asks for the
    // documents second, which is the whole point of the preview.
    const isFullExport = pelny === '1';
    const exportData = await getSchoolDocumentBulkExport(slug, {
        closedFrom: od || undefined,
        closedTo: doDate || undefined,
        readyOnly: tylkoGotowe === '1',
        preview: !isFullExport,
    });

    // The same filters the preview was built from, so the archive is the list on screen.
    const downloadHref = appendQueryString(
        `${schoolRoutes.documentExport.format({ schoolSlug: slug })}/pobierz`,
        new URLSearchParams({
            ...(od && { od }),
            ...(doDate && { do: doDate }),
            ...(tylkoGotowe === '1' && { tylkoGotowe }),
        }),
    );

    return (
        <StudentsAreaShell schoolDetails={access.schoolDetails}>
            <DocumentExportSection
                exportData={exportData}
                isFullExport={isFullExport}
                downloadHref={downloadHref}
            />
        </StudentsAreaShell>
    );
};

export default DocumentExportPage;
