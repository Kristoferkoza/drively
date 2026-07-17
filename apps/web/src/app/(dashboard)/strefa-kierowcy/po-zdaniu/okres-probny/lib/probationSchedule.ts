import { addYears, formatISO, isBefore, isValid, parseISO } from 'date-fns';

// Date from which a category B driving licence issued for the first time is
// subject to the probationary period (chapter 14 of the Act on Vehicle Drivers
// as amended by the Act of 17.10.2025, Dz.U. 2025 item 1676).
export const PROBATION_LAW_START = '2026-09-03';

// Window for "exceeding 20 points within a year of the first licence issue =
// revocation of driving privileges" (art. 103(1)(3) of the Act on Drivers).
const POINTS_WINDOW_YEARS = 1;
const STANDARD_YEARS = 2;
const B17_YEARS = 3;
// B17 restrictions (art. 91(5)) apply until the 18th birthday.
const B17_RESTRICTIONS_AGE_YEARS = 18;
// A B17 probation period runs at most until the 20th birthday (art. 91(1)(2)).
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

// ISO format + calendar validity (the regex lets through e.g. '2026-13-45').
const isValidIsoDate = (value: string): boolean =>
    ISO_DATE_PATTERN.test(value) && isValid(parseISO(value));

export const getProbationSchedule = (
    input: ProbationScheduleInput,
): ProbationSchedule => {
    if (!isValidIsoDate(input.issueDate)) {
        return { status: 'EMPTY' };
    }
    // ISO strings compare lexicographically in chronological order.
    if (input.issueDate < PROBATION_LAW_START) {
        return { status: 'NOT_COVERED' };
    }

    const issue = parseISO(input.issueDate);
    // The birth date only makes sense for B17 when the licence was issued
    // between the 17th and 18th birthday: it must precede the issue date, and
    // the 18th birthday must fall after the issue date. Any other input is
    // treated as a missing birth date.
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
