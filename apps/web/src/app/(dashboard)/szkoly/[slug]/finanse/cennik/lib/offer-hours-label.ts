/**
 * The hours summary of one course offer, for the pricing table.
 *
 * The label is bound together with no-break spaces because the column it lands
 * in is narrow: about 98 px in the desktop table at 1280 px and about 134 px in
 * the card the table collapses into below `md`, against roughly 238 px needed to
 * set the whole label on one line. It therefore wraps in both layouts, and with
 * ordinary spaces it wrapped between a count and its unit, leaving "20" on one
 * line and "godz." on the next. The no-break spaces move every break to the
 * separators instead. Widening the column is not an option here: the table
 * already fills its width, and forcing one line pushes the last two columns
 * behind a horizontal scrollbar.
 */
export const formatOfferHoursLabel = ({
    theoryHours,
    practiceHours,
}: {
    theoryHours: number;
    practiceHours: number;
}): string =>
    `${theoryHours}\u00A0godz. teorii · ${practiceHours}\u00A0godz. praktyki`;
