import type { TrainingRegister } from './training-register-schemas';

type RegisterEntry = TrainingRegister['entries'][number];

export interface TrainingRegisterYearGroup {
    readonly year: number | null;
    readonly entries: RegisterEntry[];
}

/**
 * Splits the register into one book per year, in the order the rows arrive.
 *
 * The ordinal restarts with each year, the way a paper register runs one book
 * per year, and the numbering is deliberate: an entry keeps its number whether
 * the whole register or a single year is on screen. Printed flat, though, that
 * produced 97 rows carrying 96 numbers, with two rows numbered 1 and nothing
 * saying why. The regulation calls this a numbered register and it is printed
 * for inspection, so a repeated ordinal is a formal problem, not a cosmetic one.
 *
 * Owner's decision, 2026-08-09: group by year rather than renumber. Renumbering
 * would make the screen disagree with the single-year view and with the book the
 * school keeps.
 *
 * Entries with no start date group under `null`; they have their own ordinal
 * sequence on the backend for the same reason, and hiding them inside another
 * year would put a row under a heading that does not describe it.
 */
export const groupEntriesByRegisterYear = (
    entries: readonly RegisterEntry[],
): TrainingRegisterYearGroup[] => {
    const groups: TrainingRegisterYearGroup[] = [];

    for (const entry of entries) {
        const last = groups.at(-1);
        if (last && last.year === entry.registerYear) {
            last.entries.push(entry);
            continue;
        }

        const existing = groups.find(
            (group) => group.year === entry.registerYear,
        );
        if (existing) {
            existing.entries.push(entry);
            continue;
        }

        groups.push({ year: entry.registerYear, entries: [entry] });
    }

    return groups;
};

export const formatRegisterYearHeading = (year: number | null): string =>
    year === null ? 'Bez daty rozpoczęcia' : `Rocznik ${year}`;
