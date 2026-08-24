import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getOfferEnrollmentCta } from '@/app/(public)/szkoly-jazdy/[citySlug]/[slug]/kursy/[uuid]/lib/enrollment-cta';

const enrollmentNextTarget =
    '/wyszukiwarka/kursy/15462c78-5f68-40e3-9421-2e1c653d6c85';

describe('getOfferEnrollmentCta', () => {
    it('sends a signed-in visitor straight to the enrollment target, not through an auth wall', () => {
        const cta = getOfferEnrollmentCta(true, enrollmentNextTarget, null);

        assert.equal(cta.href, enrollmentNextTarget);
        assert.equal(cta.label, 'Przejdź do zapisu');
        assert.equal(cta.secondary, null);
    });

    it('uses the seats hint for a signed-in visitor when one is available', () => {
        const cta = getOfferEnrollmentCta(
            true,
            enrollmentNextTarget,
            'Zostało ostatnie miejsce',
        );

        assert.equal(cta.hint, 'Zostało ostatnie miejsce');
    });

    it('falls back to an account-neutral hint for a signed-in visitor', () => {
        const cta = getOfferEnrollmentCta(true, enrollmentNextTarget, null);

        assert.equal(cta.hint, 'Dokończ zapis na swoim koncie.');
    });

    it('routes an anonymous visitor to registration with the enrollment target preserved', () => {
        const cta = getOfferEnrollmentCta(false, enrollmentNextTarget, null);

        assert.equal(
            cta.href,
            `/rejestracja?next=${encodeURIComponent(enrollmentNextTarget)}`,
        );
        assert.equal(cta.label, 'Zapisz się na kurs');
    });

    it('offers an anonymous visitor a secondary sign-in link with the same target', () => {
        const cta = getOfferEnrollmentCta(false, enrollmentNextTarget, null);

        assert.ok(cta.secondary);
        assert.equal(
            cta.secondary?.href,
            `/logowanie?next=${encodeURIComponent(enrollmentNextTarget)}`,
        );
        assert.equal(cta.secondary?.label, 'Masz już konto? Zaloguj się');
    });

    it('falls back to the account-benefit hint for an anonymous visitor', () => {
        const cta = getOfferEnrollmentCta(false, enrollmentNextTarget, null);

        assert.equal(
            cta.hint,
            'Konto pozwala dokończyć zapis, opłacić kurs i prowadzić go w aplikacji.',
        );
    });
});
