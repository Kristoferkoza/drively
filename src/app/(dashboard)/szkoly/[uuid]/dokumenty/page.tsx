import { FileText } from 'lucide-react';
import type { SearchParams } from 'nuqs/server';

import { DashboardHeader } from '@/components/DashboardHeader';

import { getLicenseCategories } from '@/lib/category/api';
import { schoolRoutes } from '@/lib/routes';

import { getSchoolAccessOrNotFound } from '../lib/access';
import { DocumentsSection } from './components/DocumentsSection';
import { DocumentsSummaryCards } from './components/DocumentsSummaryCards';
import { getSchoolCourseDocuments } from './lib/api';
import { loadSchoolDocumentsSearchParams } from './lib/searchParams';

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
        <div className="space-y-6">
            <DashboardHeader
                title="Dokumenty kursantów"
                description="Monitoruj PKK, orzeczenia i zgody wymagane do realizacji kursów prawa jazdy."
                icon={FileText}
                iconColor="green"
                backLinkHref={schoolRoutes.dashboard.format({
                    schoolUuid: uuid,
                })}
                backLinkText="Wróć do strony głównej"
            />

            <DocumentsSummaryCards documents={documents} />
            <DocumentsSection
                schoolUuid={uuid}
                documents={documents}
                canManageDocuments={access.canManageDocuments}
                categories={categories}
            />
        </div>
    );
}
