import { notFound } from 'next/navigation';

import { PrintPageActions } from '@/components/PrintPageActions';

import { schoolRoutes } from '@/lib/routes';
import { privatePageMetadata } from '@/lib/seo/metadata';
import { query } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import {
    getSchoolAccessOrForbidden,
    isSchoolAreaDenied,
} from '../../../lib/access';
import { SchoolAreaForbidden } from '../../../shared/components/SchoolAreaForbidden';
import { ContractDocument } from './ContractDocument';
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
    const access = await getSchoolAccessOrForbidden(slug, {
        requireCapabilitiesAny: ['students:manage'],
    });
    if (isSchoolAreaDenied(access)) {
        return (
            <SchoolAreaForbidden
                schoolSlug={slug}
                denied={access.requirement}
            />
        );
    }

    const contract = await query(
        schoolsApiPaths.membershipStudentSection.format({
            schoolSlug: slug,
            courseUuid: courseuuid,
            section: 'contract',
        }),
        rawStudentContractSchema,
        { nullableStatuses: [403, 404] },
    );
    if (!contract) notFound();

    return (
        <main className="mx-auto max-w-[210mm] space-y-4 p-4 sm:p-6">
            <style>{CONTRACT_PRINT_STYLES}</style>
            <PrintPageActions
                chromeAttr="data-contract-print-chrome"
                title="Umowa o szkolenie"
                description="Ustawa nie wymaga pisemnej umowy, ten dokument porządkuje to, co szkoła i kursant i tak ustalili. Wydruk podpisują obie strony."
                backHref={schoolRoutes.studentTab.format({
                    schoolSlug: slug,
                    courseUuid: courseuuid,
                    tab: 'formalnosci',
                })}
            />
            <ContractDocument contract={contract} />
        </main>
    );
};

export default SchoolStudentContractPage;
