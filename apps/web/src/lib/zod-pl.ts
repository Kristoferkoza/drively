import { z } from 'zod';

import { pluralizePl } from '@/utils/pluralizePl';

/**
 * One Polish message map for every schema in the product.
 *
 * The audit of 2026-08-07 sent an empty "Dodaj pojazd" form and got back
 * "Too small: expected string to have >=2 characters" under the field labelled
 * "Marka" - the library's own English, in the language of its implementation.
 * There are 407 `.min(N)` calls without a custom message against 34 with one, so
 * fixing this field by field was never going to finish; a map fixes all of them
 * at once and keeps fixing the ones nobody has written yet.
 *
 * Zod 4 ships a Polish locale and it is not usable here. Measured output:
 * "Za mała wartość: oczekiwano, że string będzie mieć >=2 znaków" names the
 * implementation type and prints an operator, "Nieprawidłow(y/a/e) UUID" ships
 * the gender placeholder to the user along with a piece of jargon, and a decimal
 * comma produces "otrzymano NaN". That trades English jargon for Polish jargon,
 * and `NaN` is on the forbidden list in the audit rubric (rule J1).
 *
 * So the rules here are: never name a type, an operator or a library concept;
 * say what to do rather than what failed; and inflect the numeral, because
 * "2 znaków" is as wrong as an English sentence would be.
 */

// Two cases, because Polish asks for two. 'Wpisz co najmniej 2 znaki' takes the
// accusative, 'Skróć do 1 znaku' the genitive, and using one form for both is
// the same mistake the audit reported in the product.
const charactersAccusative = (count: number) =>
    `${count} ${pluralizePl(count, { one: 'znak', few: 'znaki', many: 'znaków' })}`;

const charactersGenitive = (count: number) =>
    `${count} ${pluralizePl(count, { one: 'znaku', few: 'znaków', many: 'znaków' })}`;

const items = (count: number) =>
    `${count} ${pluralizePl(count, { one: 'pozycję', few: 'pozycje', many: 'pozycji' })}`;

const REQUIRED = 'To pole jest wymagane.';
const FALLBACK = 'Popraw tę wartość.';

// A Map rather than an object literal: the lookup key comes from the library, so
// indexing an object with it trips the object-injection rule, and a Map needs no
// suppression to be safe.
const formatMessages = new Map<string, string>([
    ['email', 'Podaj poprawny adres e-mail.'],
    ['url', 'Podaj poprawny adres strony, zaczynając od https://.'],
    // A uuid field is always a picker in this product: the audit found "Invalid
    // UUID" under the label "Proponowany instruktor", where the person had simply
    // not chosen anybody. Naming the identifier would explain the storage, not
    // the mistake.
    ['uuid', 'Wybierz pozycję z listy.'],
    ['guid', 'Wybierz pozycję z listy.'],
    ['datetime', 'Podaj poprawną datę i godzinę.'],
    ['date', 'Podaj poprawną datę.'],
    ['time', 'Podaj poprawną godzinę.'],
]);

const isMissing = (input: unknown) => input === undefined || input === null;

export const polishZodMessage = (issue: z.core.$ZodRawIssue): string => {
    switch (issue.code) {
        case 'invalid_type': {
            if (isMissing(issue.input)) return REQUIRED;
            // A decimal comma is the natural Polish way to write 68,5 and it
            // arrives here as NaN. Saying so would print "NaN" at the user.
            if (issue.expected === 'number') return 'Podaj liczbę.';
            if (issue.expected === 'boolean')
                return 'Zaznacz lub odznacz to pole.';
            return FALLBACK;
        }

        case 'too_small': {
            const minimum = Number(issue.minimum);
            if (issue.origin === 'string') {
                if (minimum <= 1) return REQUIRED;
                return `Wpisz co najmniej ${charactersAccusative(minimum)}.`;
            }
            if (issue.origin === 'array' || issue.origin === 'set') {
                if (minimum <= 1) return 'Wybierz co najmniej jedną pozycję.';
                return `Wybierz co najmniej ${items(minimum)}.`;
            }
            if (issue.origin === 'date') return 'Wybierz późniejszą datę.';
            if (minimum === 0) return 'Podaj wartość nie mniejszą niż zero.';
            return `Podaj wartość nie mniejszą niż ${minimum}.`;
        }

        case 'too_big': {
            const maximum = Number(issue.maximum);
            if (issue.origin === 'string') {
                return `Skróć do ${charactersGenitive(maximum)}.`;
            }
            if (issue.origin === 'array' || issue.origin === 'set') {
                return `Wybierz najwyżej ${items(maximum)}.`;
            }
            if (issue.origin === 'date') return 'Wybierz wcześniejszą datę.';
            return `Podaj wartość nie większą niż ${maximum}.`;
        }

        case 'invalid_format': {
            const format = (issue as { format?: string }).format ?? '';
            return formatMessages.get(format) ?? FALLBACK;
        }

        case 'invalid_value':
            return 'Wybierz jedną z dostępnych opcji.';

        case 'not_multiple_of':
            return `Podaj wielokrotność ${(issue as { divisor?: number }).divisor ?? 1}.`;

        // Shapes the user never causes by typing: a payload that does not match
        // the schema at all. The generic sentence is the honest answer, because
        // there is no field for the person to fix.
        case 'invalid_union':
        case 'custom':
        case 'unrecognized_keys':
        case 'invalid_key':
        case 'invalid_element':
            return FALLBACK;

        default:
            return FALLBACK;
    }
};

/**
 * Applies the map globally. Side effect on import, deliberately: a message map
 * that has to be remembered at each call site is the problem it replaces.
 */
export const applyPolishZodMessages = () => {
    z.config({ customError: polishZodMessage });
};

applyPolishZodMessages();
