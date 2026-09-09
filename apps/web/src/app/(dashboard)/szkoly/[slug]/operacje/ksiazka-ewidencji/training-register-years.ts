import type { TrainingRegister } from './training-register-schemas';

type RegisterEntry = TrainingRegister['entries'][number];

export interface TrainingRegisterYearGroup {
    readonly year: number | null;
    readonly entries: RegisterEntry[];
}

// The ordinal restarts with each year, the way a paper register runs one book
// per year, so an entry keeps its number whether the whole register or a single
// year is on screen. Printed flat that produced 97 rows carrying 96 numbers,
// and the regulation calls this a numbered register. Grouping by year rather
// than renumbering keeps the screen agreeing with the book the school keeps.
// Entries with no start date group under `null`, with their own sequence.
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
