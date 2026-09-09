// One sentence, in one place: the backend owns the same one and
// `validate-print-template-parity.mjs` fails on drift. The long dash stays,
// because the backend hashes this label into a published fingerprint.
export const PRINT_WORKING_LAYOUT_NOTICE =
    'układ roboczy v1 (2026-07) — oczekuje na potwierdzenie praktyków OSK';

export type PrintTemplateKey =
    'enrollmentDocumentationCard' | 'lessonDocumentation' | 'internalExamSheet';

// A switch, not a lookup table: the exhaustiveness check tells whoever adds the
// ninth printout that this file is part of the job. These names are not
// fingerprinted, so unlike the notice above they take a colon.
const templateName = (template: PrintTemplateKey): string => {
    switch (template) {
        case 'enrollmentDocumentationCard':
            return 'załącznik nr 3: karta przeprowadzonych zajęć';
        case 'lessonDocumentation':
            return 'karta przeprowadzonych zajęć, wpis jednej lekcji';
        case 'internalExamSheet':
            return 'arkusz przebiegu egzaminu wewnętrznego';
    }
};

/** One function, so a new printout cannot invent its own word order. */
export const printTemplateLine = (template: PrintTemplateKey): string =>
    `Wzór: ${templateName(template)} · ${PRINT_WORKING_LAYOUT_NOTICE}`;
