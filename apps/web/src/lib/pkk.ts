// A PKK ("profil kandydata na kierowcę") number is 20 digits, issued by the
// starostwo when the profile is created. It carries no letters and no "PKK-"
// prefix: the field used to suggest "np. PKK-123456", which taught the office a
// format that does not exist.
//
// Sources checked 2026-07-28: l-express.pl/pkk-poznan ("Numer PKK składa się z
// 20 cyfr"), activedrive.pl ("ciąg 20 cyfr"), gazelka.pl (worked example
// "93612 51232 00076 00056"). One outlier blog says 11 digits and is not
// supported by any other source.
export const PKK_DIGITS = 20;

// Five-digit groups follow the worked example above. Grouping is a reading aid
// on our side, not part of the number: only digits are stored and sent.
const GROUP_SIZE = 5;

// Slot indexes per group, the shape the form field renders: four boxes of five.
export const PKK_GROUPS = Array.from(
    { length: PKK_DIGITS / GROUP_SIZE },
    (_, groupIndex) =>
        Array.from(
            { length: GROUP_SIZE },
            (_, slotIndex) => groupIndex * GROUP_SIZE + slotIndex,
        ),
);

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

/**
 * What to show for a stored number: grouped when it is a real one, otherwise the
 * stored value untouched.
 *
 * Grouping strips everything that is not a digit, which turns a value that was
 * never a PKK number ("PKK-DEMO-001", left by an older import) into a plausible
 * looking "001". Showing what is actually stored says "this is wrong" instead.
 */
export const displayPkkNumber = (value: string): string =>
    toPkkDigits(value).length === PKK_DIGITS
        ? formatPkkNumber(value)
        : value.trim();

/**
 * Empty is allowed: the profile number often arrives after the student is
 * already enrolled, and blocking the whole readiness form until then would
 * stop the office recording everything else it knows.
 */
export const isPkkNumberComplete = (value: string): boolean => {
    const digits = toPkkDigits(value);
    return digits.length === 0 || digits.length === PKK_DIGITS;
};
