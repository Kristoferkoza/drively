import { createLoader, parseAsString } from 'nuqs/server';

/**
 * What the export URL carries. The address the office reads is Polish; the API
 * names underneath are English and the page translates between them, which is
 * the boundary `docs/development/language-convention.md` puts the translation
 * on.
 */
export const documentExportParsers = {
    od: parseAsString.withDefault(''),
    do: parseAsString.withDefault(''),
    tylkoGotowe: parseAsString.withDefault(''),
    pelny: parseAsString.withDefault(''),
};

export const loadDocumentExportSearchParams = createLoader(
    documentExportParsers,
);
