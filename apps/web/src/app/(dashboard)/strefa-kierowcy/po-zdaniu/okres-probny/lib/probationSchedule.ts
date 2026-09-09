import {
    addMonths,
    addYears,
    formatISO,
    isBefore,
    isValid,
    parseISO,
} from 'date-fns';

// When the probationary period for a first category B licence starts to apply
// (chapter 14 of the Act on Vehicle Drivers as amended by Dz.U. 2025 item
// 1676). For a temporary electronic licence, "obtained" means the exam-pass
// date, not the later physical document. No provision states a calendar date,
// so the 4th comes from three government acts (Dz.U. 2026 items 743, 1118 and
// 1162) against the ministry spokesperson's 3 September.
export const PROBATION_LAW_START = '2026-09-04';

// Window for "exceeding 20 points within a year of the first licence issue =
// revocation of driving privileges" (art. 103(1)(3) of the Act on Drivers).
// Unlike the probation period itself, this window always counts from the
// physical document's issue date, even for a temporary electronic licence.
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
    // The birth date only makes sense for B17 when the licence was obtained
    // between the 17th and 18th birthday: it must precede the start date, and
    // the 18th birthday must fall after the start date. Any other input is
    // treated as a missing birth date.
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
