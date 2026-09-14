import { notFound } from 'next/navigation';

import { Heading } from '@/components/Heading';
import { PrintPageActions } from '@/components/PrintPageActions';
import { DateTime } from '@/components/time/DateTime';

import type { CourseExamStatus } from '@/lib/course-exams/schemas';
import { printTemplateLine } from '@/lib/print/template-version';
import { schoolRoutes } from '@/lib/routes';
import { privatePageMetadata } from '@/lib/seo/metadata';
import { getCourseExamStatusLabel } from '@/lib/status/exams';
import { query } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import { safeGet } from '@/utils/safe-get';

import {
    getSchoolAccessOrForbidden,
    isSchoolAreaDenied,
} from '../../../../lib/access';
import { SchoolAreaForbidden } from '../../../../shared/components/SchoolAreaForbidden';
import { ExamSheetSignatureActions } from './components/ExamSheetSignatureActions';
import { EXAM_SHEET_PRINT_STYLES } from './exam-sheet-print-styles';
import {
    EXAM_SHEET_TYPE_LABELS,
    rawInternalExamSheetSchema,
} from './exam-sheet-schemas';

export const metadata = privatePageMetadata(
    'Arkusz przebiegu egzaminu wewnętrznego',
    'Dokument przebiegu egzaminu wewnętrznego wraz z podpisami egzaminatora i kursanta.',
);

const SchoolInternalExamSheetPage = async ({
    params,
}: {
    params: Promise<{ slug: string; courseuuid: string; examuuid: string }>;
}) => {
    const { slug, courseuuid, examuuid } = await params;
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

    const sheet = await query(
        schoolsApiPaths.membershipInternalExamSheet.format({
            schoolSlug: slug,
            courseUuid: courseuuid,
            examUuid: examuuid,
        }),
        rawInternalExamSheetSchema,
        { nullableStatuses: [403, 404] },
    );
    if (!sheet) notFound();

    const typeLabel = safeGet(EXAM_SHEET_TYPE_LABELS, sheet.type) ?? sheet.type;
    const statusLabel = getCourseExamStatusLabel(
        sheet.status as CourseExamStatus,
    );
    const canManageExams = access.canManageExams || access.canManageStudents;

    return (
        <main className="mx-auto max-w-3xl space-y-4 p-4 sm:p-6">
            <style>{EXAM_SHEET_PRINT_STYLES}</style>
            <PrintPageActions
                chromeAttr="data-exam-sheet-print-chrome"
                title="Arkusz egzaminu wewnętrznego"
                description="Dokument przebiegu egzaminu z miejscem na podpis egzaminatora i osoby szkolonej."
                backHref={schoolRoutes.student.format({
                    schoolSlug: slug,
                    courseUuid: courseuuid,
                })}
            />

            {/* Same sheet as the other filed documents: border, padding and
                white paper, so the three print views do not each look like a
                different product. */}
            <article
                data-exam-sheet-root
                className="space-y-4 rounded-lg border bg-white p-6"
            >
                <header className="space-y-1">
                    <Heading level={2}>
                        Arkusz przebiegu egzaminu wewnętrznego
                    </Heading>
                    <p className="text-sm">{sheet.schoolName}</p>
                    <p className="text-sm">
                        {sheet.studentName} · kategoria {sheet.category} ·
                        egzamin {typeLabel}
                    </p>
                    <p className="text-muted-foreground text-xs">
                        Podstawa: §§ 13 i 20-21 rozporządzenia w sprawie
                        szkolenia osób ubiegających się o uprawnienia do
                        kierowania pojazdami
                    </p>
                    {/* Naming the regulation without naming the template version
                        was the asymmetry: the sheet cited the law and left out
                        that its own layout is still a draft. */}
                    <p
                        data-exam-sheet-template
                        className="text-muted-foreground text-xs"
                    >
                        {printTemplateLine('internalExamSheet')}
                    </p>
                </header>

                <dl className="grid gap-3 text-sm sm:grid-cols-2">
                    <div>
                        <dt className="text-muted-foreground text-xs">
                            Termin egzaminu
                        </dt>
                        <dd>
                            {sheet.scheduledAt ? (
                                <DateTime
                                    date={sheet.scheduledAt}
                                    format="datetime"
                                />
                            ) : (
                                'nieustalony'
                            )}
                        </dd>
                    </div>
                    <div>
                        <dt className="text-muted-foreground text-xs">Wynik</dt>
                        <dd className="font-bold">{statusLabel}</dd>
                    </div>
                    {sheet.theoryPoints !== null && (
                        <div>
                            <dt className="text-muted-foreground text-xs">
                                Punkty (część teoretyczna)
                            </dt>
                            <dd>{sheet.theoryPoints}</dd>
                        </div>
                    )}
                    <div>
                        <dt className="text-muted-foreground text-xs">
                            Egzaminator
                        </dt>
                        <dd>{sheet.examinerName || 'nieprzypisany'}</dd>
                    </div>
                </dl>

                <section className="space-y-1">
                    <h3 className="text-sm font-bold">Zakres egzaminu</h3>
                    <p className="text-sm">
                        {sheet.courseScope || 'Nie odnotowano zakresu.'}
                    </p>
                </section>

                <section className="space-y-1">
                    <h3 className="text-sm font-bold">Przebieg i uwagi</h3>
                    <p className="text-sm">
                        {sheet.remarks || sheet.resultNote || 'Brak uwag.'}
                    </p>
                </section>

                <section className="grid gap-4 pt-4 text-sm sm:grid-cols-2">
                    <div>
                        <p className="font-bold">Podpis egzaminatora</p>
                        <p className="text-muted-foreground text-xs">
                            {sheet.examinerSignedAt ? (
                                <>
                                    podpisano{' '}
                                    <DateTime
                                        date={sheet.examinerSignedAt}
                                        format="datetime"
                                    />
                                </>
                            ) : (
                                'brak podpisu'
                            )}
                        </p>
                        <p className="pt-6">............................</p>
                    </div>
                    <div>
                        <p className="font-bold">Podpis osoby szkolonej</p>
                        <p className="text-muted-foreground text-xs">
                            {sheet.studentSignedAt ? (
                                <>
                                    podpisano{' '}
                                    <DateTime
                                        date={sheet.studentSignedAt}
                                        format="datetime"
                                    />
                                </>
                            ) : (
                                'brak podpisu'
                            )}
                        </p>
                        <p className="pt-6">............................</p>
                    </div>
                </section>

                <ExamSheetSignatureActions
                    schoolSlug={slug}
                    courseUuid={courseuuid}
                    examUuid={examuuid}
                    status={sheet.status}
                    examinerSignedAt={sheet.examinerSignedAt}
                    studentSignedAt={sheet.studentSignedAt}
                    canSign={canManageExams}
                />
            </article>
        </main>
    );
};

export default SchoolInternalExamSheetPage;
