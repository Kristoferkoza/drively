import { createNextPathHref } from '@/lib/auth/next-path';

interface EnrollmentCtaSecondaryLink {
    href: string;
    label: string;
}

export interface EnrollmentCtaContent {
    href: string;
    label: string;
    hint: string;
    secondary: EnrollmentCtaSecondaryLink | null;
}

const DEFAULT_HINT_ANONYMOUS =
    'Konto pozwala dokończyć zapis, opłacić kurs i prowadzić go w aplikacji.';
const DEFAULT_HINT_SIGNED_IN = 'Dokończ zapis na swoim koncie.';

/**
 * Decides where the offer page's single conversion action points (QA-WEB-049).
 *
 * A signed-in visitor already cleared the account gate somewhere else on the
 * site, so sending them through /rejestracja or /logowanie again is a dead
 * end that never brings them back to the offer. They go straight to the
 * enrollment target instead; the auth walls stay for the visitor who
 * genuinely still needs one.
 */
export const getOfferEnrollmentCta = (
    signedIn: boolean,
    enrollmentNextTarget: string,
    seatsHint: string | null,
): EnrollmentCtaContent => {
    if (signedIn) {
        return {
            href: enrollmentNextTarget,
            label: 'Przejdź do zapisu',
            hint: seatsHint ?? DEFAULT_HINT_SIGNED_IN,
            secondary: null,
        };
    }

    return {
        href: createNextPathHref('/rejestracja', enrollmentNextTarget),
        label: 'Zapisz się na kurs',
        hint: seatsHint ?? DEFAULT_HINT_ANONYMOUS,
        secondary: {
            href: createNextPathHref('/logowanie', enrollmentNextTarget),
            label: 'Masz już konto? Zaloguj się',
        },
    };
};
