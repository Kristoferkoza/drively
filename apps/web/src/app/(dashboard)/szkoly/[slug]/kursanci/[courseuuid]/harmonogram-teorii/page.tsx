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
import { TheoryScheduleDocument } from './TheoryScheduleDocument';
import { THEORY_SCHEDULE_PRINT_STYLES } from './theory-schedule-print-styles';
import { rawTheoryScheduleSchema } from './theory-schedule-schemas';

export const metadata = privatePageMetadata(
    'Harmonogram zajęć teoretycznych',
    'Dokument z terminami, miejscem i godzinami zajęć teoretycznych kursu.',
);

const SchoolTheorySchedulePage = async ({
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

    const schedule = await query(
        schoolsApiPaths.membershipStudentTheorySchedule.format({
            schoolSlug: slug,
            courseUuid: courseuuid,
        }),
        rawTheoryScheduleSchema,
        { nullableStatuses: [403, 404] },
    );
    if (!schedule) notFound();

    return (
        <main className="mx-auto max-w-[210mm] space-y-4 p-4 sm:p-6">
            <style>{THEORY_SCHEDULE_PRINT_STYLES}</style>
            <PrintPageActions
                chromeAttr="data-theory-schedule-print-chrome"
                title="Harmonogram zajęć teoretycznych kursu"
                description="Dokument wymagany ustawą: terminy, miejsce i godziny zajęć teoretycznych tego kursu wraz z odnotowaną obecnością."
                backHref={schoolRoutes.studentTab.format({
                    schoolSlug: slug,
                    courseUuid: courseuuid,
                    tab: 'formalnosci',
                })}
            />
            <TheoryScheduleDocument schedule={schedule} />
        </main>
    );
};

export default SchoolTheorySchedulePage;
