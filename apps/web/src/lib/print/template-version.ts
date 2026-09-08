// Every printed document that mirrors a regulated annex says which template it
// uses and that the layout is a draft, because none has been through review by
// driving-school practitioners. The word "zgodny" appears nowhere.
//
// One sentence, in one place, because a review found it on six documents and
// missing from two. The backend owns the same sentence for what it composes,
// and `scripts/claude/validate-print-template-parity.mjs` fails on drift.
//
// The long dash stays here against the house rule: the backend hashes this
// label into `PUBLISHED_FINGERPRINTS` and repunctuating it would edit a
// published template, while calling it v2 would claim a change that never
// happened. `validate-no-em-dash.mjs` allows this path for that reason.
export const PRINT_WORKING_LAYOUT_NOTICE =
    'układ roboczy v1 (2026-07) — oczekuje na potwierdzenie praktyków OSK';

export type PrintTemplateKey =
    'enrollmentDocumentationCard' | 'lessonDocumentation' | 'internalExamSheet';

// A switch, not a lookup table: the exhaustiveness check is what tells whoever
// adds the ninth printout that this file is part of the job. These names are not
// fingerprinted, so unlike the notice above they take a colon: "załącznik nr 3,
// karta przeprowadzonych zajęć" read like two items of a list rather than one
// document named twice.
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

/**
 * The header line, assembled the same way on every sheet.
 *
 * One function rather than one string per document, so a new printout cannot
 * invent its own word order and quietly read as a different kind of disclaimer.
 */
export const printTemplateLine = (template: PrintTemplateKey): string =>
    `Wzór: ${templateName(template)} · ${PRINT_WORKING_LAYOUT_NOTICE}`;
