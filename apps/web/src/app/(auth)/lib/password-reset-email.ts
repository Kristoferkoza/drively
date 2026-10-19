import { BRAND_SLUG } from '@/lib/brand';

// Session storage rather than the link: an address in the URL ends up in the
// history, in proxy logs and in the next request's `Referer`.
const STORAGE_KEY = `${BRAND_SLUG}:zapomnialem-hasla`;

export const rememberPasswordResetEmail = (email: string) => {
    try {
        sessionStorage.setItem(STORAGE_KEY, email.trim());
    } catch {
        // Private mode and blocked storage throw; the link must still navigate.
    }
};

/** Read once: a later visit to the reset page starts empty again. */
export const takePasswordResetEmail = (): string => {
    try {
        const email = sessionStorage.getItem(STORAGE_KEY) ?? '';
        sessionStorage.removeItem(STORAGE_KEY);
        return email;
    } catch {
        return '';
    }
};
