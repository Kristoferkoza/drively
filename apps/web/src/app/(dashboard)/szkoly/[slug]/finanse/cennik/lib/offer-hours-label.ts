// Two numbers and one unit, because the column is about 98 px wide and the
// sentence this used to spell out needed 238 px on one line. What each number
// counts is said once, by the column header and by the card's field label.
//
// The no-break space keeps the second count with "godz.": a break there would
// leave a number reading as a count of nothing.
const NO_BREAK_SPACE = ' ';

export const formatOfferHoursLabel = ({
    theoryHours,
    practiceHours,
}: {
    theoryHours: number;
    practiceHours: number;
}): string => `${theoryHours} / ${practiceHours}${NO_BREAK_SPACE}godz.`;
