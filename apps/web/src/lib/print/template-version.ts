// One sentence, in one place: the backend owns the same one and
// `validate-print-template-parity.mjs` fails on drift. The long dash stays,
// because the backend hashes this label into a published fingerprint.
export const PRINT_WORKING_LAYOUT_NOTICE =
    'układ roboczy v1 (2026-07) — oczekuje na potwierdzenie praktyków OSK';

// Only the web composes the exam sheet, so this one has no backend copy to match.
export const PRINT_WORKING_LAYOUT_NOTICE_V2 =
    'układ roboczy v2 (2026-10), oczekuje na potwierdzenie praktyków OSK';

export type PrintTemplateKey =
    'enrollmentDocumentationCard' | 'lessonDocumentation' | 'internalExamSheet';

// A switch, not a lookup table: the exhaustiveness check tells whoever adds the
// ninth printout that this file is part of the job. These names are not
// fingerprinted, so unlike the notice above they take a colon.
const templateParts = (
    template: PrintTemplateKey,
): [name: string, notice: string] => {
    switch (template) {
        case 'enrollmentDocumentationCard':
            return [
                'załącznik nr 3: karta przeprowadzonych zajęć',
                PRINT_WORKING_LAYOUT_NOTICE,
            ];
        case 'lessonDocumentation':
            return [
                'karta przeprowadzonych zajęć, wpis jednej lekcji',
                PRINT_WORKING_LAYOUT_NOTICE,
            ];
        case 'internalExamSheet':
            return [
                'arkusz przebiegu egzaminu wewnętrznego',
                PRINT_WORKING_LAYOUT_NOTICE_V2,
            ];
    }
};

/** One function, so a new printout cannot invent its own word order. */
export const printTemplateLine = (template: PrintTemplateKey): string => {
    const [name, notice] = templateParts(template);
    return `Wzór: ${name} · ${notice}`;
};
