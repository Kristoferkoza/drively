import { appendQueryString, routePath } from './path';

export const authRoutes = {
    login: routePath('/logowanie'),
    logout: routePath('/wyloguj'),
    register: routePath('/rejestracja'),
    /** Where a social sign-up finishes the fields the provider does not carry. */
    socialOnboarding: routePath('/rejestracja/social/uzupelnij'),
    forgotPassword: routePath('/zapomnialem-hasla'),
    checkEmail: routePath('/sprawdz-email'),
    /** The screen that collects an acceptance the account still owes. */
    consents: routePath('/zgody'),
} as const;

// One name for the address a failed social sign-in lands on, so its four
// call sites cannot drift on the query that tells the screen what happened.
export const SOCIAL_SESSION_ERROR_HREF = appendQueryString(
    authRoutes.login.format(),
    new URLSearchParams({ socialAuthError: 'invalid_session' }),
);
