// First aid hours are a legal subset of the advertised theory total, not a
// block on top of it, so a category B offer showing 30 hours of theory already
// contains its 4 hours of first aid. Pre-purchase screens name that split so a
// buyer sees the full scope before paying. Returns the plain hours label when
// the category has no legal first aid minimum, so no screen invents a breakdown.
export const formatTheoryHoursWithFirstAid = (
    theoryHours: number,
    firstAidHours: number,
): string =>
    firstAidHours > 0
        ? `${theoryHours} godz. teorii (w tym ${firstAidHours} godz. pierwszej pomocy)`
        : `${theoryHours} godz. teorii`;
