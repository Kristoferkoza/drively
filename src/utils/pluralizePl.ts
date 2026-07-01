/**
 * Polish plural forms used by {@link pluralizePl} / {@link formatCountPl}.
 *
 * - `one`: used for 1 (e.g. "1 pracownik")
 * - `few`: used for 2-4 except 12-14 (e.g. "2 pracownicy", "4 pracownicy")
 * - `many`: used for 0, 5-21..., and 12-14 (e.g. "0 pracowników", "5 pracowników", "12 pracowników")
 */
export type PluralForms = {
    /** Singular form used with 1. */
    one: string;
    /** Paucal form used with 2-4, except 12-14. */
    few: string;
    /** Plural form used with 0, 5+, and 12-14. */
    many: string;
};

/**
 * Returns the correct Polish noun/adjective form for the given number.
 *
 * Rules implemented:
 * - 1 → `one`
 * - 12-14 → `many` (special-case for teens)
 * - numbers ending with 2-4 → `few`
 * - everything else → `many`
 *
 * Notes:
 * - Uses the absolute value of `n` and truncates decimals (e.g. 2.9 → 2).
 * - Works well for most UI counters; irregular nouns are outside the scope.
 *
 * @param n - The number to pluralize for.
 * @param forms - The word forms to choose from.
 * @returns The selected form (`one`, `few`, or `many`).
 */
export const pluralizePl = (n: number, forms: PluralForms): string => {
    const abs = Math.abs(Math.trunc(n));

    if (abs === 1) return forms.one;

    const lastTwo = abs % 100;
    const last = abs % 10;

    if (lastTwo >= 12 && lastTwo <= 14) return forms.many;

    if (last >= 2 && last <= 4) return forms.few;

    return forms.many;
};

/**
 * Formats a number with a correctly pluralized Polish form.
 *
 * @example
 * formatCountPl(1, { one: "pracownik", few: "pracownicy", many: "pracowników" }) // "1 pracownik"
 * formatCountPl(3, { one: "pracownik", few: "pracownicy", many: "pracowników" }) // "3 pracownicy"
 * formatCountPl(12, { one: "pracownik", few: "pracownicy", many: "pracowników" }) // "12 pracowników"
 *
 * @param n - The number to include in the output.
 * @param forms - The word forms to choose from.
 * @returns A string in the form `${n} <correct form>`.
 */
export const formatCountPl = (n: number, forms: PluralForms): string =>
    `${n} ${pluralizePl(n, forms)}`;

/**
 * Polish forms for the calendar-day noun ("dzień"). It pluralizes uniformly to
 * "dni" for every value except 1, so `few` and `many` share the same form.
 */
export const DAY_PLURAL_FORMS: PluralForms = {
    one: 'dzień',
    few: 'dni',
    many: 'dni',
};

/**
 * Formats a day count with the correct Polish form ("1 dzień", "2 dni",
 * "5 dni"). Use for any UI counter over days so a value of 1 never renders the
 * ungrammatical "1 dni".
 */
export const formatDaysPl = (n: number): string =>
    formatCountPl(n, DAY_PLURAL_FORMS);
