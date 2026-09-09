// No-break spaces because the column is about 98 px against the 238 px the label
// needs on one line, and with ordinary spaces it wrapped between a count and its
// unit. Widening pushes the last two columns behind a scrollbar.
export const formatOfferHoursLabel = ({
    theoryHours,
    practiceHours,
}: {
    theoryHours: number;
    practiceHours: number;
}): string =>
    `${theoryHours}\u00A0godz. teorii · ${practiceHours}\u00A0godz. praktyki`;
