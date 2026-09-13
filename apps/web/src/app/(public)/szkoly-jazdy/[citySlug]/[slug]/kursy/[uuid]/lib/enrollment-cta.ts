import { createNextPathHref } from '@/lib/auth/next-path';
import { authRoutes } from '@/lib/routes';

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

// A signed-in visitor already cleared the account gate elsewhere, so sending them
// through login again is a dead end that never brings them back to the offer.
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
        href: createNextPathHref(
            authRoutes.register.format(),
            enrollmentNextTarget,
        ),
        label: 'Zapisz się na kurs',
        hint: seatsHint ?? DEFAULT_HINT_ANONYMOUS,
        secondary: {
            href: createNextPathHref(
                authRoutes.login.format(),
                enrollmentNextTarget,
            ),
            label: 'Masz już konto? Zaloguj się',
        },
    };
};
