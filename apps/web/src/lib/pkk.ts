// A PKK number is 20 digits, no letters and no prefix: the field used to suggest a
// prefixed example, which taught the office a format that does not exist.
const PKK_DIGITS = 20;

// Five-digit groups follow the worked example above. Grouping is a reading aid
// on our side, not part of the number: only digits are stored and sent.
const GROUP_SIZE = 5;

/** Digits only, capped at the real length, so a paste cannot overflow it. */
export const toPkkDigits = (value: string): string =>
    value.replace(/\D/g, '').slice(0, PKK_DIGITS);

/** `93612 51232 00076 00056` - what the office reads off the printout. */
export const formatPkkNumber = (value: string): string => {
    const digits = toPkkDigits(value);
    const groups: string[] = [];

    for (let index = 0; index < digits.length; index += GROUP_SIZE) {
        groups.push(digits.slice(index, index + GROUP_SIZE));
    }

    return groups.join(' ');
};

// Grouping strips everything that is not a digit, which would turn a value that
// was never a PKK number, left by an older import, into a plausible looking
// short one. Showing what is actually stored says "this is wrong" instead.
export const displayPkkNumber = (value: string): string =>
    toPkkDigits(value).length === PKK_DIGITS
        ? formatPkkNumber(value)
        : value.trim();
