import { foldPolish } from '@/lib/fold-polish';

import type { TrainingRegister } from './training-register-schemas';

type RegisterEntry = TrainingRegister['entries'][number];

// The register has no pagination, so finding one person is a filter over the
// entries already loaded; each keeps its ordinal, as on the paper page.
export const filterRegisterEntriesByName = (
    entries: readonly RegisterEntry[],
    query: string,
): RegisterEntry[] => {
    const text = foldPolish(query.trim());
    if (!text) return [...entries];

    return entries.filter((entry) => foldPolish(entry.fullName).includes(text));
};
