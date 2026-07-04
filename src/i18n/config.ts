export const locales = ['pl', 'uk', 'de', 'en'] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = 'pl';

export const LOCALE_COOKIE = 'NEXT_LOCALE';

// Natywne nazwy jezykow (nie tlumaczone - nazwa jezyka jest stala).
export const localeNames: Record<Locale, string> = {
    pl: 'Polski',
    uk: 'Українська',
    de: 'Deutsch',
    en: 'English',
};

export function isSupportedLocale(value: unknown): value is Locale {
    return (
        typeof value === 'string' &&
        (locales as readonly string[]).includes(value)
    );
}

export function resolveLocale(value: unknown): Locale {
    return isSupportedLocale(value) ? value : defaultLocale;
}
