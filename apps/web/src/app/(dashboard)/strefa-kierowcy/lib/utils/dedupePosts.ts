/**
 * Deduplicates posts across sections by uuid. Sections are processed in the
 * given order: a post lands in the first section where it appears, and is
 * skipped in later sections (and as a duplicate within the same section). Each
 * section is trimmed to `limit` items after deduplication.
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
