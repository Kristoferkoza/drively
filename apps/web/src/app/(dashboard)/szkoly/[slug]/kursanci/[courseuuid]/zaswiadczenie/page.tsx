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

    // 404 also covers "not issued yet": there is no unsigned preview, because a
    // sheet that looks like a certificate is one to whoever receives it.
    const certificate = await query(
        schoolsApiPaths.membershipStudentCompletionCertificateDocument.format({
            schoolSlug: slug,
            courseUuid: courseuuid,
        }),
        rawCompletionCertificateDocumentSchema,
        { nullableStatuses: [401, 403, 404] },
    );
    if (!certificate) notFound();

    return (
        <main className="mx-auto max-w-4xl space-y-4 p-4 sm:p-6">
            <style>{CERTIFICATE_PRINT_STYLES}</style>
            <PrintPageActions
                chromeAttr="data-certificate-print-chrome"
                title="Zaświadczenie o ukończeniu szkolenia"
                description="Ustawa dopuszcza elektroniczną dokumentację kursu z wyłączeniem zaświadczenia, ten wydruk jest formą, którą kursant otrzymuje."
                backHref={schoolRoutes.student.format({
                    schoolSlug: slug,
                    courseUuid: courseuuid,
                })}
            />
            <CertificateDocument certificate={certificate} />
        </main>
    );
};

export default SchoolCompletionCertificatePage;
