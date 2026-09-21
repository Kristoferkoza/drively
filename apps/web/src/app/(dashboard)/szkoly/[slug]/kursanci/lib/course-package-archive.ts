import { strToU8, zipSync } from 'fflate';

import { formatIsoDate } from '@/lib/formatters/date';

import type { CompletionPackage } from './schemas/completion-package';

type PackageDocument = CompletionPackage['documents'][number];

/** Rendered PDFs by the document they came from; null when the page failed. */
type RenderedDocuments = ReadonlyMap<PackageDocument, Uint8Array | null>;

interface ArchiveCourse {
    uuid: string;
    closedAt: Date | null;
    documents: PackageDocument[];
}

// The web's own print pages. The other package entries, the PKK return and the
// settlement, point at a tab of the course card, not at a document.
const PRINT_ROUTE =
    /^(zaswiadczenie|harmonogram-teorii|umowa|dokumentacja\/wydruk|egzamin\/[0-9a-f-]+)$/;

const isPrintable = (document: PackageDocument) =>
    document.available && PRINT_ROUTE.test(document.route);

export const printableDocuments = (documents: PackageDocument[]) =>
    documents.filter(isPrintable);

// Sorts by closing date and tells apart two courses closed the same day, with
// no learner's name in it: a folder listing is read by people nobody gave the
// files to.
const courseFolder = (course: ArchiveCourse) =>
    `${course.closedAt ? formatIsoDate(course.closedAt) : 'w-toku'}-${course.uuid.slice(0, 8)}`;

const skipReason = (document: PackageDocument) => {
    if (!document.available) return document.reason;
    if (!PRINT_ROUTE.test(document.route))
        return 'Pozycja kompletu, nie dokument do druku.';
    return 'Nie udało się przygotować dokumentu.';
};

/** One course's PDFs under its own folder, and what the manifest says about it. */
const packCourse = (course: ArchiveCourse, pdfs: RenderedDocuments) => {
    const folder = courseFolder(course);
    const files: Record<string, Uint8Array> = {};
    const included: string[] = [];
    const skipped: string[] = [];
    let failed = 0;

    for (const document of course.documents) {
        const pdf = pdfs.get(document);
        if (!pdf) {
            if (isPrintable(document)) failed += 1;
            skipped.push(`${document.title}: ${skipReason(document)}`);
            continue;
        }

        const name = `${String(included.length + 1).padStart(2, '0')}-${document.route.split('/')[0]}.pdf`;
        files[`${folder}/${name}`] = pdf;
        included.push(`${name}  ${document.title}`);
    }

    return { folder, files, included, skipped, failed };
};

const closingLine = (course: ArchiveCourse) =>
    course.closedAt
        ? `Kurs zamknięty ${formatIsoDate(course.closedAt)}.`
        : 'Kurs jeszcze trwa.';

/**
 * One zip for one course, or null when not a single page rendered: an empty
 * archive looks like a correct result and is worse than an error.
 */
export const buildCoursePackageArchive = ({
    course,
    pdfs,
}: {
    course: ArchiveCourse;
    pdfs: RenderedDocuments;
}) => {
    const { folder, files, included, skipped, failed } = packCourse(
        course,
        pdfs,
    );
    if (included.length === 0) return null;

    files[`${folder}/spis.txt`] = strToU8(
        [
            'Komplet dokumentów kursu',
            closingLine(course),
            '',
            'W archiwum:',
            ...included,
            ...(skipped.length ? ['', 'Pominięte:', ...skipped] : []),
            '',
        ].join('\n'),
    );

    return {
        fileName: `komplet-${folder}.zip`,
        body: zipSync(files),
        documentCount: included.length,
        failedCount: failed,
    };
};

/**
 * Every course of a bulk export in one zip. Folders carry no names, so the
 * manifest is where the office reads whose folder is whose.
 */
export const buildBulkExportArchive = ({
    fileName,
    courses,
    skippedCourses,
    pdfs,
}: {
    fileName: string;
    courses: (ArchiveCourse & { studentName: string })[];
    skippedCourses: { studentName: string; reason: string }[];
    pdfs: RenderedDocuments;
}) => {
    const files: Record<string, Uint8Array> = {};
    const sections: string[] = [];
    let documentCount = 0;
    let failedCount = 0;

    for (const course of courses) {
        const packed = packCourse(course, pdfs);
        Object.assign(files, packed.files);
        documentCount += packed.included.length;
        failedCount += packed.failed;
        sections.push(
            '',
            `${packed.folder}  ${course.studentName}`,
            closingLine(course),
            ...packed.included,
            ...(packed.skipped.length ? ['Pominięte:', ...packed.skipped] : []),
        );
    }

    if (documentCount === 0) return null;

    files['spis.txt'] = strToU8(
        [
            'Eksport dokumentów końcowych',
            `Kursy: ${courses.length}. Dokumenty w archiwum: ${documentCount}.`,
            ...sections,
            ...(skippedCourses.length
                ? [
                      '',
                      'Kursy pominięte w eksporcie:',
                      ...skippedCourses.map(
                          (course) => `${course.studentName}: ${course.reason}`,
                      ),
                  ]
                : []),
            '',
        ].join('\n'),
    );

    return {
        fileName: `${fileName}.zip`,
        body: zipSync(files),
        documentCount,
        failedCount,
    };
};
