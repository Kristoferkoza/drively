/**
 * The one sentence every printed regulated document owes its reader.
 *
 * Drively renders documents that mirror annexes to the driving-instruction
 * regulation, and none of those layouts has been through review by driving school
 * (OSK) practitioners yet. Until that gate closes the product must not let a sheet
 * pass for an approved form, so each one states its template and says the layout
 * is a draft. The word "zgodny" ("compliant") deliberately appears nowhere
 * (L26-DOC-03, DESIGN.md §8).
 *
 * It lives here because the review of 2026-08-08 found the line on six documents
 * and missing from two, and the one missing it called itself "Oficjalna
 * dokumentacja lekcji jazdy" - the strongest title of the eight on the sheet least
 * willing to admit what it is. Six copies of a sentence are six chances to forget
 * the seventh.
 *
 * The backend owns the same sentence for the documents it composes
 * (`apps/backend/apps/schools/services/print_templates.py`);
 * `scripts/claude/validate-print-template-parity.mjs` fails when the two drift.
 */
/**
 * The long dash stays in this one sentence, against the house rule that replaces
 * it everywhere else (owner's decision, 2026-08-09).
 *
 * The backend hashes this label into `PUBLISHED_FINGERPRINTS`, whose test says to
 * append the next version rather than edit a published one. Repunctuating v1 is
 * that edit; calling it v2 would tell a school the layout changed when it did not.
 * The sentence has to read identically in both runtimes, so the exception reaches
 * here too.
 */
export const PRINT_WORKING_LAYOUT_NOTICE =
    'układ roboczy v1 (2026-07) — oczekuje na potwierdzenie praktyków OSK';

/** What each web-rendered document calls its own template. */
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
