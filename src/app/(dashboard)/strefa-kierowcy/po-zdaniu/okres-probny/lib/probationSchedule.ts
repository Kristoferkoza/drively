import { addMonths, addYears, formatISO, isBefore, parseISO } from 'date-fns';

// Data, od ktorej wydane po raz pierwszy prawo jazdy kat. B podlega
// okresowi probnemu (rozdzial 14 ustawy o kierujacych pojazdami w brzmieniu
// nadanym ustawa z 17.10.2025, Dz.U. 2025 poz. 1676).
export const PROBATION_LAW_START = '2026-09-03';

const RESTRICTIONS_MONTHS = 8;
const STANDARD_YEARS = 2;
const B17_YEARS = 3;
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
          restrictionsEnd: string;
          probationEnd: string;
          endCappedByBirthday: boolean;
          b17WithoutBirthDate: boolean;
      };

const toIsoDate = (date: Date): string =>
    formatISO(date, { representation: 'date' });

export const getProbationSchedule = (
    input: ProbationScheduleInput,
): ProbationSchedule => {
    if (!ISO_DATE_PATTERN.test(input.issueDate)) {
        return { status: 'EMPTY' };
    }
    // Stringi ISO porownuja sie leksykograficznie zgodnie z chronologia.
    if (input.issueDate < PROBATION_LAW_START) {
        return { status: 'NOT_COVERED' };
    }

    const issue = parseISO(input.issueDate);
    const hasBirthDate =
        input.isB17 &&
        ISO_DATE_PATTERN.test(input.birthDate) &&
        input.birthDate < input.issueDate;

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
        restrictionsEnd: toIsoDate(addMonths(issue, RESTRICTIONS_MONTHS)),
        probationEnd: toIsoDate(probationEnd),
        endCappedByBirthday,
        b17WithoutBirthDate: input.isB17 && !hasBirthDate,
    };
};
