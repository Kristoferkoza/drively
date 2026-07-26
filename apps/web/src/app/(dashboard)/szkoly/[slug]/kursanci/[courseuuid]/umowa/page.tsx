import { notFound } from 'next/navigation';

import { schoolRoutes } from '@/lib/routes';
import { privatePageMetadata } from '@/lib/seo/metadata';
import { query } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import { getSchoolAccessOrNotFound } from '../../../lib/access';
import { ContractDocument } from './ContractDocument';
import { ContractPageActions } from './ContractPageActions';
import { CONTRACT_PRINT_STYLES } from './contract-print-styles';
import { rawStudentContractSchema } from './contract-schemas';

export const metadata = privatePageMetadata(
    'Umowa o szkolenie',
    'Dokument porządkujący ustalenia szkoły i kursanta: zakres szkolenia, cena i harmonogram płatności.',
);

const SchoolStudentContractPage = async ({
    params,
}: {
    params: Promise<{ slug: string; courseuuid: string }>;
}) => {
    const { slug, courseuuid } = await params;
    await getSchoolAccessOrNotFound(slug, {
        requireCapabilitiesAny: ['students:manage'],
    });

    const contract = await query(
        schoolsApiPaths.membershipStudentContract.format({
            schoolSlug: slug,
            courseUuid: courseuuid,
        }),
        rawStudentContractSchema,
        { nullableStatuses: [401, 403, 404] },
    );
    if (!contract) notFound();

    return (
        <main className="mx-auto max-w-4xl space-y-4 p-4 sm:p-6">
            <style>{CONTRACT_PRINT_STYLES}</style>
            <ContractPageActions
                backHref={schoolRoutes.student.format({
                    schoolSlug: slug,
                    courseUuid: courseuuid,
                })}
            />
            <ContractDocument contract={contract} />
        </main>
    );
};

export default SchoolStudentContractPage;
