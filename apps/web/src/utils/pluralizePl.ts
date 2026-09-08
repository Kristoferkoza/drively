// `few` covers 2-4 except 12-14, `many` covers 0, 5 and up, and 12-14.
export type PluralForms = {
    one: string;
    few: string;
    many: string;
};

const polishPluralRules = new Intl.PluralRules('pl-PL');

// Counts are normalised to a non-negative integer first: 2.9 counts as 2, where
// the raw rule answers `other`, a form Polish UI copy does not carry.
export const pluralizePl = (n: number, forms: PluralForms): string => {
    const category = polishPluralRules.select(Math.abs(Math.trunc(n)));

    if (category === 'one') return forms.one;
    if (category === 'few') return forms.few;

    return forms.many;
};

export const formatCountPl = (n: number, forms: PluralForms): string =>
    `${n} ${pluralizePl(n, forms)}`;

// "dzień" pluralises to "dni" for every value except 1, so both plural forms
// are the same word.
const DAY_PLURAL_FORMS: PluralForms = {
    one: 'dzień',
    few: 'dni',
    many: 'dni',
};

// Use for every day counter, so a value of 1 never renders as "1 dni".
export const formatDaysPl = (n: number): string =>
    formatCountPl(n, DAY_PLURAL_FORMS);
