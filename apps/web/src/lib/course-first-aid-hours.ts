// First aid hours are a legal subset of the advertised theory total, so a B offer
// showing 30 hours already contains its 4. Returns the plain label when the
// category has no legal minimum, so no screen invents a breakdown.
export const formatTheoryHoursWithFirstAid = (
    theoryHours: number,
    firstAidHours: number,
): string =>
    firstAidHours > 0
        ? `${theoryHours} godz. teorii (w tym ${firstAidHours} godz. pierwszej pomocy)`
        : `${theoryHours} godz. teorii`;
