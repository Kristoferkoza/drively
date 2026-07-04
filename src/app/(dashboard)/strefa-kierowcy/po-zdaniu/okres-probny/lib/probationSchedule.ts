import { addYears, formatISO, isBefore, isValid, parseISO } from 'date-fns';

// Data, od ktorej wydane po raz pierwszy prawo jazdy kat. B podlega
// okresowi probnemu (rozdzial 14 ustawy o kierujacych pojazdami w brzmieniu
// nadanym ustawa z 17.10.2025, Dz.U. 2025 poz. 1676).
export const PROBATION_LAW_START = '2026-09-03';

// Okno "przekroczenie 20 punktow w ciagu roku od pierwszego wydania prawa
// jazdy = cofniecie uprawnien" (art. 103 ust. 1 pkt 3 ustawy o kierujacych).
const POINTS_WINDOW_YEARS = 1;
const STANDARD_YEARS = 2;
const B17_YEARS = 3;
// Ograniczenia B17 (art. 91 ust. 5) obowiazuja do 18. urodzin.
const B17_RESTRICTIONS_AGE_YEARS = 18;
// Okres probny B17 trwa maksymalnie do 20. urodzin (art. 91 ust. 1 pkt 2).
const B17_AGE_CAP_YEARS = 20;

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export interface ProbationScheduleInput {
    issueDate: string;
    isB17: boolean;
    birthDate: string;
}

export type ProbationSchedule =
    | { status: 'EMPTY' }
    | { status: 'NOT_COVERED' }
    | {
          status: 'COVERED';
          probationStart: string;
          pointsWindowEnd: string;
          b17RestrictionsEnd: string | null;
          probationEnd: string;
          endCappedByBirthday: boolean;
          b17WithoutBirthDate: boolean;
      };

const toIsoDate = (date: Date): string =>
    formatISO(date, { representation: 'date' });

// Format ISO + poprawnosc kalendarzowa (regex przepuszcza np. '2026-13-45').
const isValidIsoDate = (value: string): boolean =>
    ISO_DATE_PATTERN.test(value) && isValid(parseISO(value));

export const getProbationSchedule = (
    input: ProbationScheduleInput,
): ProbationSchedule => {
    if (!isValidIsoDate(input.issueDate)) {
        return { status: 'EMPTY' };
    }
    // Stringi ISO porownuja sie leksykograficznie zgodnie z chronologia.
    if (input.issueDate < PROBATION_LAW_START) {
        return { status: 'NOT_COVERED' };
    }

    const issue = parseISO(input.issueDate);
    // Data urodzenia jest sensowna dla B17 tylko, gdy wydanie nastapilo
    // miedzy 17. a 18. urodzinami: musi byc przed data wydania, a 18.
    // urodziny musza wypadac po dacie wydania. Inny input traktujemy jak
    // brak daty urodzenia.
    const adultBirthday = isValidIsoDate(input.birthDate)
        ? addYears(parseISO(input.birthDate), B17_RESTRICTIONS_AGE_YEARS)
        : null;
    const hasBirthDate =
        input.isB17 &&
        adultBirthday !== null &&
        input.birthDate < input.issueDate &&
        isBefore(issue, adultBirthday);

    let probationEnd = addYears(
        issue,
        input.isB17 ? B17_YEARS : STANDARD_YEARS,
    );
    let endCappedByBirthday = false;

    if (hasBirthDate) {
        const birthdayCap = addYears(
            parseISO(input.birthDate),
            B17_AGE_CAP_YEARS,
        );
        if (isBefore(birthdayCap, probationEnd)) {
            probationEnd = birthdayCap;
            endCappedByBirthday = true;
        }
    }

    return {
        status: 'COVERED',
        probationStart: input.issueDate,
        pointsWindowEnd: toIsoDate(addYears(issue, POINTS_WINDOW_YEARS)),
        b17RestrictionsEnd:
            hasBirthDate && adultBirthday !== null
                ? toIsoDate(adultBirthday)
                : null,
        probationEnd: toIsoDate(probationEnd),
        endCappedByBirthday,
        b17WithoutBirthDate: input.isB17 && !hasBirthDate,
    };
};
