import { safeGet } from '@/utils/safe-get';

/** The four states the tiles count, by the Polish address segment and the API value. */
export const DOCUMENT_STATE_FILTERS = {
    'do-weryfikacji': 'DELIVERED',
    braki: 'MISSING',
    'do-poprawy': 'NEEDS_CORRECTION',
    zaakceptowane: 'ACCEPTED',
} as const;

export type DocumentStateParam = keyof typeof DOCUMENT_STATE_FILTERS;

const STATE_FILTER_BY_PARAM: Record<string, string> = DOCUMENT_STATE_FILTERS;

/** An unknown segment filters nothing rather than reaching the API as typed. */
export const toDocumentStateFilter = (stan: string): string =>
    safeGet(STATE_FILTER_BY_PARAM, stan) ?? '';
