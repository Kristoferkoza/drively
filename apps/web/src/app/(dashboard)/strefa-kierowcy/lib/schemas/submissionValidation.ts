import { z } from 'zod';

export const DRIVER_ZONE_MAX_INLINE_LINKS = 3;
const DRIVER_ZONE_INLINE_URL_PATTERN = /https?:\/\/[^\s<>()]+/gi;
const DRIVER_ZONE_BLOCKED_LINK_DOMAINS = [
    'bit.ly',
    'cutt.ly',
    'goo.gl',
    'is.gd',
    'ow.ly',
    'rebrand.ly',
    'shorturl.at',
    't.co',
    'tinyurl.com',
];
const DRIVER_ZONE_BLOCKED_SUBMISSION_PHRASES = [
    '100% zdasz',
    'bez egzaminu',
    'bez kursu i egzaminu',
    'gwarancja zdania',
    'kup prawo jazdy',
    'lewe dokumenty',
    'prawo jazdy bez egzaminu',
    'pewny egzamin',
    'załatwię prawo jazdy',
    'załatwimy prawo jazdy',
];

export const getDriverZoneInlineUrlCount = (values: string[]): number =>
    values.reduce(
        (count, value) =>
            count + (value.match(DRIVER_ZONE_INLINE_URL_PATTERN) ?? []).length,
        0,
    );

const getDriverZoneUrlDomain = (value: string): string => {
    try {
        return new URL(value).hostname.toLowerCase().replace(/^www\./, '');
    } catch {
        return '';
    }
};

export const usesBlockedDriverZoneDomain = (value: string): boolean => {
    const domain = getDriverZoneUrlDomain(value);
    if (!domain) return false;

    return DRIVER_ZONE_BLOCKED_LINK_DOMAINS.some(
        (blockedDomain) =>
            domain === blockedDomain || domain.endsWith(`.${blockedDomain}`),
    );
};

export const hasBlockedDriverZonePhrase = (value: string): boolean => {
    const normalizedValue = value
        .toLocaleLowerCase('pl-PL')
        .split(/\s+/)
        .join(' ');

    return DRIVER_ZONE_BLOCKED_SUBMISSION_PHRASES.some((phrase) =>
        normalizedValue.includes(phrase),
    );
};

export const optionalUrlSchema = z
    .string()
    .trim()
    .refine((value) => value === '' || z.url().safeParse(value).success, {
        message: 'Podaj poprawny adres URL.',
    });

export const optionalEmailSchema = z
    .string()
    .trim()
    .refine((value) => value === '' || z.email().safeParse(value).success, {
        message: 'Podaj poprawny adres e-mail.',
    });

export const optionalDateStringSchema = z
    .string()
    .trim()
    .refine((value) => value === '' || z.iso.date().safeParse(value).success, {
        message: 'Podaj poprawną datę.',
    });

export const optionalBooleanSchema = z.preprocess(
    (value) => value === true || value === 'true',
    z.boolean(),
);

export const optionalPriceAmountSchema = z.preprocess(
    (value) => (value === '' || value == null ? null : value),
    z.coerce.number().nonnegative('Cena nie może być ujemna.').nullable(),
);

export const optionalSalaryAmountSchema = z.preprocess(
    (value) => (value === '' || value == null ? null : value),
    z.coerce
        .number()
        .int('Podaj pełną kwotę bez groszy.')
        .nonnegative('Kwota nie może być ujemna.')
        .nullable(),
);
