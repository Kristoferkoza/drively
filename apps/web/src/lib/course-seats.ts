// `null` means the school never stated a capacity and has to read as silence: it
// must look neither like room nor like none. One function, because the card, the
// profile and the checkout all have to answer the same way.
export const describeSeatsLeft = (seatsLeft: number | null): string | null => {
    if (seatsLeft === null) return null;
    if (seatsLeft === 0) return 'Brak wolnych miejsc';
    if (seatsLeft === 1) return 'Zostało ostatnie miejsce';
    if (seatsLeft <= 4) return `Zostały ${seatsLeft} miejsca`;
    return `Zostało ${seatsLeft} miejsc`;
};
