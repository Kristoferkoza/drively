/** Section order decides: a post lands in the first section it appears in, then each is trimmed. */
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
