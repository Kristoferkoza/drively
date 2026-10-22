// A Polish domestic number has nine digits. The lead forms check it loosely: a
// school or a learner with an unusual number is still worth calling back.
const MINIMUM_PHONE_DIGITS = 9;

export const hasEnoughPhoneDigits = (value: string): boolean =>
    (value.match(/\d/g) ?? []).length >= MINIMUM_PHONE_DIGITS;
