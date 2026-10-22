import { parseAsString } from 'nuqs/server';

import { createPaginationLoader } from '@/lib/pagination';

// The filters behind the sheet: its button counts them and its reset clears them.
const studentSheetFilterParsers = {
    status: parseAsString.withDefault(''),
    instruktor: parseAsString.withDefault(''),
    platnosc: parseAsString.withDefault(''),
    postep: parseAsString.withDefault(''),
    etap: parseAsString.withDefault(''),
    naleznosci: parseAsString.withDefault(''),
};

export const STUDENT_SHEET_FILTER_KEYS = Object.keys(
    studentSheetFilterParsers,
) as Array<keyof typeof studentSheetFilterParsers>;

// One set for the page's loader and the list's URL state; `nuqs/server` parsers serve both.
export const studentListParsers = {
    szukaj: parseAsString.withDefault(''),
    kategoria: parseAsString.withDefault(''),
    ...studentSheetFilterParsers,
    sortowanie: parseAsString.withDefault('name-asc'),
};

export const loadSchoolStudentsSearchParams =
    createPaginationLoader(studentListParsers);
