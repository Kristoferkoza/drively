'use server';

import { cookies } from 'next/headers';

import {
    LOCALE_COOKIE,
    isSupportedLocale,
    resolveLocale,
    type Locale,
} from './config';

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

export async function getUserLocale(): Promise<Locale> {
    const store = await cookies();

    return resolveLocale(store.get(LOCALE_COOKIE)?.value);
}

export async function setUserLocale(locale: Locale): Promise<void> {
    // Nigdy nie zapisujemy wartosci spoza obslugiwanych locale.
    if (!isSupportedLocale(locale)) return;

    const store = await cookies();

    store.set(LOCALE_COOKIE, locale, {
        maxAge: ONE_YEAR_SECONDS,
        sameSite: 'lax',
        path: '/',
    });
}
