/**
 * How long each institution normally takes, and when waiting stops being normal.
 *
 * These four sentences are the only content in the panel that nobody can derive
 * from data, so each one carries the date it was checked. They age quietly, so
 * they get a review every quarter; a stale range here is worse than no range,
 * because it tells the learner to stop worrying when they should be calling.
 */
export interface WaitingWindow {
    /** Human phrasing of the usual wait, shown under the case owner. */
    typical: string;
    /** After this many days the learner is told to ask about the case. */
    nudgeAfterDays: number;
    /** What to do once the wait stops being normal. */
    nudge: string;
    /** ISO date of the last verification of the numbers above. */
    verifiedOn: string;
}

export const WAITING_WINDOWS = {
    documentVerification: {
        typical: 'Szkoła zwykle sprawdza dokument w 1 do 3 dni roboczych.',
        nudgeAfterDays: 5,
        nudge: 'Napisz do szkoły i zapytaj, czy dokument dotarł.',
        verifiedOn: '2026-08-14',
    },
    pkkAtOffice: {
        typical:
            'Wydział komunikacji zwykle wydaje PKK od ręki, najdalej w 2 dni robocze.',
        nudgeAfterDays: 5,
        nudge: 'Zadzwoń do wydziału komunikacji i podaj numer sprawy.',
        verifiedOn: '2026-08-14',
    },
    pkkAtSchool: {
        typical:
            'Szkoła trzyma PKK na czas kursu i zwraca je po wydaniu zaświadczenia.',
        nudgeAfterDays: 14,
        nudge: 'Zapytaj w biurze, czy profil wrócił do systemu.',
        verifiedOn: '2026-08-14',
    },
    wordExamDate: {
        typical:
            'Na termin w WORD czeka się zwykle od 5 tygodni do ponad 2 miesięcy.',
        nudgeAfterDays: 60,
        nudge: 'Sprawdź wolne terminy na info-kierowca.pl albo zapytaj w szkole.',
        verifiedOn: '2026-08-14',
    },
} as const satisfies Record<string, WaitingWindow>;
