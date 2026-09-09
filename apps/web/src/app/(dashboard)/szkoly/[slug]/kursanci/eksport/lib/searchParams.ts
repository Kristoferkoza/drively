import { createLoader, parseAsString } from 'nuqs/server';

/** The address is Polish and the API names are English; this page is that boundary. */
export const documentExportParsers = {
    od: parseAsString.withDefault(''),
    do: parseAsString.withDefault(''),
    tylkoGotowe: parseAsString.withDefault(''),
    pelny: parseAsString.withDefault(''),
};

export const loadDocumentExportSearchParams = createLoader(
    documentExportParsers,
);
