// Two numbers and one unit, to fit a column about 98 px wide; the header and the field
// label say what each counts. The no-break space keeps the second count with "godz.".
const NO_BREAK_SPACE = ' ';

export const formatOfferHoursLabel = ({
    theoryHours,
    practiceHours,
}: {
    theoryHours: number;
    practiceHours: number;
}): string => `${theoryHours} / ${practiceHours}${NO_BREAK_SPACE}godz.`;
