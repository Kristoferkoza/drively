import { z } from 'zod';

// Amounts stay in whole złote all the way to the database, so groszy are refused, never rounded.
export const WHOLE_ZLOTY_MESSAGE = 'Podaj kwotę w pełnych złotych, np. 1200.';

// Money typed by hand carries thousands spaces (plain or non-breaking) and a decimal comma.
export const parseAmountInput = (value: string) =>
    Number(value.replace(/\s/g, '').replace(',', '.'));

// An empty field reads as 0, which a form that needs a price refuses on its own.
export const wholeZlotyFormValueSchema = z.preprocess(
    (value) => (typeof value === 'string' ? parseAmountInput(value) : value),
    z
        .number(WHOLE_ZLOTY_MESSAGE)
        .int(WHOLE_ZLOTY_MESSAGE)
        .nonnegative('Kwota nie może być ujemna.'),
);
