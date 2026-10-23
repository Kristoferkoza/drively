import {
    addMonths,
    addYears,
    formatISO,
    isBefore,
    isValid,
    parseISO,
} from 'date-fns';

// Chapter 14 of the Act on Vehicle Drivers as amended by Dz.U. 2025 item 1676.
// For a temporary electronic licence, obtained means the exam-pass date. No
// provision states a date; the 4th comes from Dz.U. 2026 items 743, 1118, 1162.
export const PROBATION_LAW_START = '2026-09-04';

// Art. 103(1)(3) of the Act on Drivers. Unlike the probation period itself, this
// window always counts from the physical document's issue date.
const POINTS_WINDOW_YEARS = 1;
const STANDARD_YEARS = 2;
const B17_YEARS = 3;
// B17 territorial restriction (art. 8a(1)(1)) applies until the 18th birthday.
const B17_RESTRICTIONS_AGE_YEARS = 18;
// B17 chaperone requirement (art. 8a(1)(2)): 6 months from the start date,
// capped at the 18th birthday - a separate, shorter window than the
// territorial restriction above.
const B17_CHAPERONE_MONTHS = 6;
// A B17 probation period runs at most until the 20th birthday (art. 91(1)(2)).
const B17_AGE_CAP_YEARS = 20;

const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export interface ProbationScheduleInput {
    // Physical/digital document issue date, or, when hasTemporaryELicense is
    // set, the state practical exam pass date (the correct start date for a
    // temporary electronic licence).
    startDate: string;
    hasTemporaryELicense: boolean;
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
          // True when the points window was computed from the exam-pass date
          // rather than the physical document's actual issue date, because a
          // temporary electronic licence has no issue date to anchor it yet.
          pointsWindowApproximated: boolean;
          b17TerritorialRestrictionEnd: string | null;
          b17ChaperoneRequirementEnd: string | null;
          probationEnd: string;
          endCappedByBirthday: boolean;
          b17WithoutBirthDate: boolean;
      };

const toIsoDate = (date: Date): string =>
    formatISO(date, { representation: 'date' });

// ISO format + calendar validity (the regex lets through e.g. '2026-13-45').
const isValidIsoDate = (value: string): boolean =>
    ISO_DATE_PATTERN.test(value) && isValid(parseISO(value));

export const getProbationSchedule = (
    input: ProbationScheduleInput,
): ProbationSchedule => {
    if (!isValidIsoDate(input.startDate)) {
        return { status: 'EMPTY' };
    }
    // ISO strings compare lexicographically in chronological order.
    if (input.startDate < PROBATION_LAW_START) {
        return { status: 'NOT_COVERED' };
    }

    const start = parseISO(input.startDate);
    // B17 only makes sense when the licence came between the 17th and 18th
    // birthday: it must precede the start date and the 18th must fall after it.
    // Any other input is treated as a missing birth date.
    const adultBirthday = isValidIsoDate(input.birthDate)
        ? addYears(parseISO(input.birthDate), B17_RESTRICTIONS_AGE_YEARS)
        : null;
    const hasBirthDate =
        input.isB17 &&
        adultBirthday !== null &&
        input.birthDate < input.startDate &&
        isBefore(start, adultBirthday);

    let probationEnd = addYears(
        start,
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

    let b17ChaperoneRequirementEnd: Date | null = null;
    if (hasBirthDate && adultBirthday !== null) {
        const sixMonthsOn = addMonths(start, B17_CHAPERONE_MONTHS);
        b17ChaperoneRequirementEnd = isBefore(adultBirthday, sixMonthsOn)
            ? adultBirthday
            : sixMonthsOn;
    }

    return {
        status: 'COVERED',
        probationStart: input.startDate,
        pointsWindowEnd: toIsoDate(addYears(start, POINTS_WINDOW_YEARS)),
        pointsWindowApproximated: input.hasTemporaryELicense,
        b17TerritorialRestrictionEnd:
            hasBirthDate && adultBirthday !== null
                ? toIsoDate(adultBirthday)
                : null,
        b17ChaperoneRequirementEnd:
            b17ChaperoneRequirementEnd !== null
                ? toIsoDate(b17ChaperoneRequirementEnd)
                : null,
        probationEnd: toIsoDate(probationEnd),
        endCappedByBirthday,
        b17WithoutBirthDate: input.isB17 && !hasBirthDate,
    };
};

interface ProbationScheduleRow {
    label: string;
    date: string;
    description: string;
}

export const getProbationScheduleRows = (
    schedule: ProbationSchedule,
    hasTemporaryELicense: boolean,
): ProbationScheduleRow[] => {
    if (schedule.status !== 'COVERED') return [];

    const rows: ProbationScheduleRow[] = [
        {
            label: 'Start okresu próbnego',
            date: schedule.probationStart,
            description: hasTemporaryELicense
                ? 'dzień zdania egzaminu państwowego (tymczasowe prawo jazdy w mObywatelu)'
                : 'dzień wydania prawa jazdy',
        },
        ...(schedule.b17ChaperoneRequirementEnd
            ? [
                  {
                      label: 'Koniec obowiązku pasażera-opiekuna (B17)',
                      date: schedule.b17ChaperoneRequirementEnd,
                      description:
                          '6 miesięcy od uzyskania prawa jazdy: z przodu musi siedzieć pasażer spełniający warunki opiekuna (art. 8a ust. 1 pkt 2 i ust. 2)',
                  },
              ]
            : []),
        ...(schedule.b17TerritorialRestrictionEnd
            ? [
                  {
                      label: '18. urodziny - koniec ograniczenia terytorialnego (B17)',
                      date: schedule.b17TerritorialRestrictionEnd,
                      description:
                          'do tego dnia jazda tylko na terytorium Polski (art. 8a ust. 1 pkt 1)',
                  },
              ]
            : []),
        {
            label: 'Koniec surowego okna punktowego',
            date: schedule.pointsWindowEnd,
            description: schedule.pointsWindowApproximated
                ? 'pierwszy rok od wydania dokumentu, powyżej 20 punktów oznacza cofnięcie uprawnień - liczony tu od dnia egzaminu, bo dokument jeszcze nie ma daty wydania; po odbiorze dokumentu sprawdź go ponownie'
                : 'pierwszy rok od wydania: powyżej 20 punktów oznacza cofnięcie uprawnień',
        },
        {
            label: 'Koniec okresu próbnego',
            date: schedule.probationEnd,
            description: schedule.endCappedByBirthday
                ? 'skrócony przez 20. urodziny'
                : schedule.b17WithoutBirthDate
                  ? 'przy B17 podaj datę urodzenia, bo 20. urodziny mogą skrócić ten termin'
                  : 'jeśli nic go nie przedłuży',
        },
    ];

    // Validation sets no age threshold, so the 18th birthday can fall after the
    // points window and the build order does not guarantee chronology. ISO dates
    // compare lexicographically in chronological order.
    return rows.sort((a, b) =>
        a.date < b.date ? -1 : a.date > b.date ? 1 : 0,
    );
};
