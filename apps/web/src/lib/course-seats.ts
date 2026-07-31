/**
 * How many seats an offer has left, said in words (L26-MKT-04).
 *
 * `null` means the school never stated a capacity, and that has to read as
 * silence: a school that says nothing about seats must not look like a school
 * with room, and must not look like a school without it either. One function,
 * because the search card, the profile and the checkout all have to answer the
 * same way or the learner sees two different truths on two screens.
 */
export const describeSeatsLeft = (seatsLeft: number | null): string | null => {
    if (seatsLeft === null) return null;
    if (seatsLeft === 0) return 'Brak wolnych miejsc';
    if (seatsLeft === 1) return 'Zostało ostatnie miejsce';
    if (seatsLeft <= 4) return `Zostały ${seatsLeft} miejsca`;
    return `Zostało ${seatsLeft} miejsc`;
};
