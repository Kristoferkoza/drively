// The label is bound together with no-break spaces because the column it lands
// in is narrow, about 98 px in the desktop table against roughly 238 px needed
// to set it on one line. With ordinary spaces it wrapped between a count and
// its unit. Widening the column is not an option: the table already fills its
// width, and forcing one line pushes the last two columns behind a scrollbar.
export const formatOfferHoursLabel = ({
    theoryHours,
    practiceHours,
}: {
    theoryHours: number;
    practiceHours: number;
}): string =>
    `${theoryHours}\u00A0godz. teorii · ${practiceHours}\u00A0godz. praktyki`;
