import { notFound } from 'next/navigation';

import { privatePageMetadata } from '@/lib/seo/metadata';
import { query } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import {
    getSchoolAccessOrForbidden,
    isSchoolAreaDenied,
} from '../../lib/access';
import { SchoolAreaForbidden } from '../../shared/components/SchoolAreaForbidden';
import { canAccessStudentOperations } from '../../shared/lib/school-area-navigation';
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
    const access = await getSchoolAccessOrForbidden(slug, {
        requireCapabilitiesAny: ['students:view'],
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
    const { schoolDetails } = access;
    if (!canAccessStudentOperations(schoolDetails)) {
        return (
            <SchoolAreaForbidden
                titleAs="h2"
                schoolSlug={slug}
                denied="tab:operations:inquiries"
            />
        );
    }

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
