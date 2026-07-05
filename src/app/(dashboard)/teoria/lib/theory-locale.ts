import { getUserLocale } from '@/i18n/locale';

const TRANSLATABLE_LANGS = new Set(['uk', 'de', 'en']);

// Zwraca kod jezyka dla API teorii, albo undefined gdy PL/nieznany (backend serwuje wtedy baze PL).
export function resolveTheoryLang(locale: string): string | undefined {
    return TRANSLATABLE_LANGS.has(locale) ? locale : undefined;
}

export async function getTheoryLang(): Promise<string | undefined> {
    return resolveTheoryLang(await getUserLocale());
}
