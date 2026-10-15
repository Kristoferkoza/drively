import { PrintPageActions } from '@/components/PrintPageActions';

import { schoolRoutes } from '@/lib/routes';
import { privatePageMetadata } from '@/lib/seo/metadata';
import { query } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import {
    getSchoolAccessOrForbidden,
    isSchoolAreaDenied,
} from '../../../lib/access';
import { PrintRecordMissing } from '../../../shared/components/PrintRecordMissing';
import { SchoolAreaForbidden } from '../../../shared/components/SchoolAreaForbidden';
import { CertificateDocument } from './CertificateDocument';
import { CERTIFICATE_PRINT_STYLES } from './certificate-print-styles';
import { rawCompletionCertificateDocumentSchema } from './certificate-schemas';

export const metadata = privatePageMetadata(
    'Zaświadczenie o ukończeniu szkolenia',
    'Wydruk zaświadczenia wydanego kursantowi po spełnieniu przesłanek art. 27 ustawy.',
);

const SchoolCompletionCertificatePage = async ({
    params,
}: {
    params: Promise<{ slug: string; courseuuid: string }>;
}) => {
    const { slug, courseuuid } = await params;
    const backHref = schoolRoutes.studentTab.format({
        schoolSlug: slug,
        courseUuid: courseuuid,
        tab: 'formalnosci',
    });
    const access = await getSchoolAccessOrForbidden(slug, {
        requireCapabilitiesAny: ['students:view'],
    });
    if (isSchoolAreaDenied(access)) {
        return (
            <SchoolAreaForbidden
                denied={access.requirement}
                schoolSlug={slug}
            />
        );
    }

    // No unsigned preview: a sheet that looks like a certificate is one to
    // whoever receives it. A 404 here means it has not been issued yet, not that
    // the address is wrong, so it gets its own message and a way back.
    const certificate = await query(
        schoolsApiPaths.membershipStudentCompletionCertificateDocument.format({
            schoolSlug: slug,
            courseUuid: courseuuid,
        }),
        rawCompletionCertificateDocumentSchema,
        { nullableStatuses: [403, 404] },
    );
    if (!certificate) {
        return (
            <PrintRecordMissing
                titleLevel={1}
                title="Zaświadczenie o ukończeniu szkolenia"
                message="Zaświadczenie dla tego kursu nie zostało jeszcze wydane."
                backHref={backHref}
                backLabel="Wróć do kursanta"
            />
        );
    }

    return (
        <main className="mx-auto max-w-[210mm] space-y-4 p-4 sm:p-6">
            <style>{CERTIFICATE_PRINT_STYLES}</style>
            <PrintPageActions
                chromeAttr="data-certificate-print-chrome"
                title="Zaświadczenie o ukończeniu szkolenia"
                description="Ustawa dopuszcza elektroniczną dokumentację kursu z wyłączeniem zaświadczenia, ten wydruk jest formą, którą kursant otrzymuje."
                backHref={schoolRoutes.studentTab.format({
                    schoolSlug: slug,
                    courseUuid: courseuuid,
                    tab: 'formalnosci',
                })}
            />
            <CertificateDocument certificate={certificate} />
        </main>
    );
};

export default SchoolCompletionCertificatePage;
