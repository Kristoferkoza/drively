import { notFound } from 'next/navigation';

import { privatePageMetadata } from '@/lib/seo/metadata';
import { query } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import { SchoolAreaForbidden } from '../../_shared/components/SchoolAreaForbidden';
import { canAccessStudentOperations } from '../../_shared/lib/schoolAreaNavigation';
import { getSchoolAccessOrNotFound } from '../../lib/access';
import { StudentLeadsBoard } from './StudentLeadsBoard';
import { rawStudentLeadListSchema } from './student-lead-schemas';

export const metadata = privatePageMetadata(
    'Zapytania kursantów',
    'Pytania z publicznego profilu szkoły od osób, które nie są jeszcze zapisane.',
);

const SchoolStudentLeadsPage = async ({
    params,
    searchParams,
}: {
    params: Promise<{ slug: string }>;
    searchParams: Promise<{ zamkniete?: string }>;
}) => {
    const { slug } = await params;
    const { zamkniete } = await searchParams;
    const showClosed = zamkniete === '1';
    const { schoolDetails } = await getSchoolAccessOrNotFound(slug, {
        requireCapabilitiesAny: ['students:view'],
    });
    if (!canAccessStudentOperations(schoolDetails)) {
        return (
            <SchoolAreaForbidden
                schoolSlug={slug}
                title="Zapytania kursantów są poza Twoim zakresem"
                description="To kolejka prowadzona przez sekretariat. Poproś właściciela o uprawnienie „Kursanci: zarządzanie”, jeśli masz odpowiadać na zapytania."
            />
        );
    }

    const leads = await query(
        schoolsApiPaths.membershipStudentLeads.format({ schoolSlug: slug }),
        rawStudentLeadListSchema,
        {
            nullableStatuses: [401, 403, 404],
            params: showClosed ? { zamkniete: '1' } : undefined,
        },
    );
    if (!leads) notFound();

    return (
        <StudentLeadsBoard
            leads={leads}
            schoolSlug={slug}
            showClosed={showClosed}
        />
    );
};

export default SchoolStudentLeadsPage;
