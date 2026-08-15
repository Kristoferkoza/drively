/**
 * Polish plural forms used by {@link pluralizePl} / {@link formatCountPl}.
 *
 * - `one`: used for 1 (e.g. "1 pracownik")
 * - `few`: used for 2-4 except 12-14 (e.g. "2 pracownicy", "4 pracownicy")
 * - `many`: used for 0, 5-21..., and 12-14 (e.g. "0 pracowników", "5 pracowników", "12 pracowników")
 */
export type PluralForms = {
    one: string;
    few: string;
    many: string;
};

const polishPluralRules = new Intl.PluralRules('pl-PL');

/**
 * Returns the correct Polish noun/adjective form for the given number.
 *
 * The rule itself comes from the platform, so 12-14 keeping `many` while 2-4
 * take `few` is ICU's business rather than ours. Counts are normalised to a
 * non-negative integer first: 2.9 counts as 2, where the raw rule would answer
 * `other`, a form Polish UI copy does not carry.
 */
export const pluralizePl = (n: number, forms: PluralForms): string => {
    const category = polishPluralRules.select(Math.abs(Math.trunc(n)));

    if (category === 'one') return forms.one;
    if (category === 'few') return forms.few;

    return forms.many;
};

/**
 * Formats a number with a correctly pluralized Polish form.
 *
 * @example
 * formatCountPl(1, { one: "pracownik", few: "pracownicy", many: "pracowników" }) // "1 pracownik"
 * formatCountPl(3, { one: "pracownik", few: "pracownicy", many: "pracowników" }) // "3 pracownicy"
 * formatCountPl(12, { one: "pracownik", few: "pracownicy", many: "pracowników" }) // "12 pracowników"
 */
export const formatCountPl = (n: number, forms: PluralForms): string =>
    `${n} ${pluralizePl(n, forms)}`;

/**
 * Polish forms for the calendar-day noun ("dzień"). It pluralizes uniformly to
 * "dni" for every value except 1, so `few` and `many` share the same form.
 */
const DAY_PLURAL_FORMS: PluralForms = {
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
