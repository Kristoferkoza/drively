import { formatNumber } from '@/lib/formatters/number';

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

type Hours = number | { done: number; required: number };

const formatHours = (hours: Hours): string =>
    typeof hours === 'number'
        ? formatNumber(hours)
        : `${formatNumber(hours.done)}/${formatNumber(hours.required)}`;

// A course's own hours, where theory excludes first aid: the card, the contract
// and the certificate all say "26 godz. teorii + 4 godz. pierwszej pomocy".
export const formatTheoryAndFirstAidHours = (
    theory: Hours,
    firstAid: Hours,
): string => {
    const firstAidRequired =
        typeof firstAid === 'number' ? firstAid : firstAid.required;

    return firstAidRequired > 0
        ? `${formatHours(theory)} godz. teorii + ${formatHours(firstAid)} godz. pierwszej pomocy`
        : `${formatHours(theory)} godz. teorii`;
};
