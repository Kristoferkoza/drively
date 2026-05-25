import type { SearchParams } from 'nuqs/server';
import { FileText } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { getSchoolAccessOrNotFound } from '../lib/access';
import { DocumentsSection } from './components/DocumentsSection';
import { DocumentsSummaryCards } from './components/DocumentsSummaryCards';
import { loadSchoolDocumentsSearchParams } from './lib/searchParams';
import { getSchoolCourseDocuments } from './lib/service';

export default async function DocumentsPage({
    params,
    searchParams,
}: {
    params: Promise<{ uuid: string }>;
    searchParams: Promise<SearchParams>;
}) {
    const { uuid } = await params;
    const { szukaj, kategoria, typ, status, limit, offset } =
        await loadSchoolDocumentsSearchParams(searchParams);

    const access = await getSchoolAccessOrNotFound(uuid, {
        requireGroupsAny: ['documentView'],
    });

    const documents = await getSchoolCourseDocuments(uuid, {
        search: szukaj,
        category: kategoria,
        type: typ,
        status,
        limit,
        offset,
    });

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Dokumenty kursantów"
                description="Monitoruj PKK, orzeczenia i zgody wymagane do realizacji kursów prawa jazdy."
                icon={FileText}
                iconColor="green"
                backLinkHref={`/szkoly/${uuid}`}
                backLinkText="Wróć do strony głównej"
            />

            <DocumentsSummaryCards documents={documents} />
            <DocumentsSection
                schoolUuid={uuid}
                documents={documents}
                canManageDocuments={access.canManageDocuments}
            />
        </div>
    );
}
