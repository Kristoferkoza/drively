/**
 * Deduplikuje posty pomiedzy sekcjami po uuid. Sekcje sa przetwarzane w podanej
 * kolejnosci: post trafia do pierwszej sekcji, w ktorej wystapi, a w kolejnych
 * sekcjach (oraz jako duplikat w tej samej sekcji) jest pomijany. Kazda sekcja
 * jest przycinana do `limit` pozycji po deduplikacji.
 */
export const dedupeDriverZonePostsAcrossSections = <T extends { uuid: string }>(
    sections: T[][],
    limit: number,
): T[][] => {
    const seen = new Set<string>();

    return sections.map((section) => {
        const deduped: T[] = [];

        for (const item of section) {
            if (deduped.length >= limit) break;
            if (seen.has(item.uuid)) continue;

            seen.add(item.uuid);
            deduped.push(item);
        }

        return deduped;
    });
};
