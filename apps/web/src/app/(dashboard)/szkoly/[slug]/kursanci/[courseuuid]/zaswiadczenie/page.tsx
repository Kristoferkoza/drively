import Link from 'next/link';

import { AlertCircle } from 'lucide-react';

import { Heading } from '@/components/Heading';
import { PrintPageActions } from '@/components/PrintPageActions';
import { Button } from '@/components/ui/button';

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

    // No unsigned preview: a sheet that looks like a certificate is one to
    // whoever receives it. A 404 here means it has not been issued yet, not that
    // the address is wrong, so it gets its own message and a way back.
    const backHref = schoolRoutes.student.format({
        schoolSlug: slug,
        courseUuid: courseuuid,
    });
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
            <main className="mx-auto max-w-3xl space-y-4 p-4 sm:p-6">
                <Heading level={1}>
                    Zaświadczenie o ukończeniu szkolenia
                </Heading>
                <div
                    role="alert"
                    className="text-danger-text rounded-md border border-red-600/30 bg-red-600/10 p-4 text-sm"
                >
                    <div className="flex items-start gap-2">
                        <AlertCircle
                            className="mt-0.5 size-4 shrink-0"
                            aria-hidden="true"
                        />
                        <p>
                            Zaświadczenie dla tego kursu nie zostało jeszcze
                            wydane.
                        </p>
                    </div>
                </div>
                <Button asChild variant="outline">
                    <Link href={backHref}>Wróć do kursanta</Link>
                </Button>
            </main>
        );
    }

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
