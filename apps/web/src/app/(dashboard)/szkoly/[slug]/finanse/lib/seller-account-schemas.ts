import { z } from 'zod';

export const rawSellerAccountSchema = z.object({
    status: z.string(),
    statusLabel: z.string(),
    onboardingStatus: z.string(),
    onboardingLabel: z.string(),
    canSell: z.boolean(),
    taxId: z.string(),
    registryId: z.string(),
    bankAccount: z.string(),
    companyDataSubmittedAt: z.string().nullable(),
});

export type SellerAccount = z.infer<typeof rawSellerAccountSchema>;

export interface SellerAccountState {
    tone: 'ready' | 'waiting' | 'missing';
    headline: string;
    hint: string;
}

/**
 * What the school is told about its ability to take money.
 *
 * Three states, because they need three different actions from the reader: it
 * works, somebody is looking at it, or nobody has given us the data yet.
 * `canSell` comes from the backend rather than being recomputed here, so the
 * rule has one answer.
 */
export const describeSellerAccountState = (
    account: SellerAccount,
): SellerAccountState => {
    if (account.canSell) {
        return {
            tone: 'ready',
            headline: 'Szkoła może przyjmować płatności',
            hint: 'Dane firmy zostały zaakceptowane. Zmiana danych wyłączy sprzedaż do ponownej akceptacji.',
        };
    }

    if (account.companyDataSubmittedAt) {
        return {
            tone: 'waiting',
            headline: 'Dane firmy czekają na weryfikację',
            hint: 'Sprawdzamy je. Do tego czasu kursanci nie mogą kupić kursu w Twojej szkole.',
        };
    }

    return {
        tone: 'missing',
        headline: 'Podaj dane firmy, żeby zacząć sprzedawać',
        hint: 'Bez NIP-u, REGON-u i rachunku nie mamy komu przekazać pieniędzy, więc checkout odmawia zakupu.',
    };
};

/**
 * What the form sends. The three numbers are only length checked here: their
 * checksums live on the backend, and repeating the algorithm in the client would
 * give the same number two verdicts.
 *
 * Deliberately not in the server action module: a client component importing a
 * non-function export from a 'use server' file receives a proxy, and the form
 * resolver then fails with "not a Zod schema".
 */
export const sellerCompanyDataSchema = z.object({
    schoolSlug: z.string().min(1),
    // Length and shape are checked on the backend, where the checksums live.
    // Repeating the algorithm here would give the same number two verdicts.
    taxId: z.string().min(10, 'NIP ma dziesięć cyfr.'),
    registryId: z.string().min(9, 'REGON ma dziewięć albo czternaście cyfr.'),
    bankAccount: z.string().min(26, 'Numer rachunku ma 26 cyfr.'),
});
