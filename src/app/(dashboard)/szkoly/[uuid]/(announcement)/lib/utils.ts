export const sortPinnedThenNewest = (
    a: { pinned: boolean; date: Date },
    b: { pinned: boolean; date: Date },
) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return b.date.getTime() - a.date.getTime();
};
