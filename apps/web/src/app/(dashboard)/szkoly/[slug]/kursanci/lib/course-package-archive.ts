import { strToU8, zipSync } from 'fflate';

import { formatIsoDate } from '@/lib/formatters/date';

import type { CompletionPackage } from './schemas/completion-package';

type PackageDocument = CompletionPackage['documents'][number];

// The web's own print pages. The other package entries, the PKK return and the
// settlement, point at a tab of the course card, not at a document.
const PRINT_ROUTE =
    /^(zaswiadczenie|harmonogram-teorii|umowa|dokumentacja\/wydruk|egzamin\/[0-9a-f-]+)$/;

export const printableDocuments = (packageState: CompletionPackage) =>
    packageState.documents.filter(
        (document) => document.available && PRINT_ROUTE.test(document.route),
    );

// Sorts by closing date and tells apart two courses closed the same day, with
// no learner's name in it: a folder listing is read by people nobody gave the
// files to.
const archiveFolder = (packageState: CompletionPackage, courseUuid: string) =>
    `${packageState.closedAt ? formatIsoDate(packageState.closedAt) : 'w-toku'}-${courseUuid.slice(0, 8)}`;

const skipReason = (document: PackageDocument) => {
    if (!document.available) return document.reason;
    if (!PRINT_ROUTE.test(document.route))
        return 'Pozycja kompletu, nie dokument do druku.';
    return 'Nie udało się przygotować dokumentu.';
};

/**
 * One zip for one course, or null when not a single page rendered: an empty
 * archive looks like a correct result and is worse than an error.
 */
export const buildCoursePackageArchive = ({
    packageState,
    courseUuid,
    pdfs,
}: {
    packageState: CompletionPackage;
    courseUuid: string;
    pdfs: ReadonlyMap<string, Uint8Array | null>;
}) => {
    const folder = archiveFolder(packageState, courseUuid);
    const files: Record<string, Uint8Array> = {};
    const included: string[] = [];
    const skipped: string[] = [];

    let index = 0;
    for (const document of packageState.documents) {
        const pdf = pdfs.get(document.route);
        if (!document.available || !pdf) {
            skipped.push(`${document.title}: ${skipReason(document)}`);
            continue;
        }

        index += 1;
        const name = `${String(index).padStart(2, '0')}-${document.route.split('/')[0]}.pdf`;
        files[`${folder}/${name}`] = pdf;
        included.push(`${name}  ${document.title}`);
    }

    if (included.length === 0) return null;

    const manifest = [
        'Komplet dokumentów kursu',
        packageState.closedAt
            ? `Kurs zamknięty ${formatIsoDate(packageState.closedAt)}.`
            : 'Kurs jeszcze trwa.',
        '',
        'W archiwum:',
        ...included,
        ...(skipped.length ? ['', 'Pominięte:', ...skipped] : []),
        '',
    ].join('\n');
    files[`${folder}/spis.txt`] = strToU8(manifest);

    return { fileName: `komplet-${folder}.zip`, body: zipSync(files) };
};
