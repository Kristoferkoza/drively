/** The rows a queue card shows, and how many of the backend's count it leaves out. */
export const getQueueCardRows = <TItem>(
    items: readonly TItem[],
    { limit, totalCount }: { limit?: number; totalCount: number },
) => {
    const visibleItems = limit === undefined ? items : items.slice(0, limit);

    return {
        visibleItems,
        moreCount: Math.max(0, totalCount - visibleItems.length),
    };
};
