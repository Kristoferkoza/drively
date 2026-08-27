/**
 * QA-WEB-086: first aid hours are a legal subset of the advertised theory
 * total (§ 9 ust. 1 pkt 1 of the training-hours regulation), not a block on
 * top of it, so a category B offer showing "30h teorii" already contains its
 * 4h of first aid. Pre-purchase screens name that split so a buyer sees the
 * full scope before paying, instead of meeting it for the first time on a
 * post-purchase progress bar.
 *
 * Returns the plain hours label when the category carries no legal first aid
 * minimum (e.g. C/D, recognised from cat. B; trailer categories with no
 * statutory theory minimum at all), so a screen never claims a breakdown the
 * regulation does not require.
 */
export const formatTheoryHoursWithFirstAid = (
    theoryHours: number,
    firstAidHours: number,
): string =>
    firstAidHours > 0
        ? `${theoryHours}h teorii (w tym ${firstAidHours}h pierwszej pomocy)`
        : `${theoryHours}h teorii`;
