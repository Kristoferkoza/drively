import { notFound } from 'next/navigation';

import { privatePageMetadata } from '@/lib/seo/metadata';
import { query } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import { getStudentOperationsAccess } from '../../lib/student-operations-access';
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
    const { access, denial } = await getStudentOperationsAccess(
        slug,
        'tab:operations:inquiries',
    );
    if (!access) return denial;

    const leads = await query(
        schoolsApiPaths.membershipStudentLeads.format({ schoolSlug: slug }),
        rawStudentLeadListSchema,
        {
            nullableStatuses: [403, 404],
            params: showClosed ? { includeClosed: '1' } : undefined,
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
