import { resolveNotificationRoute } from './actionRoute';

describe('resolveNotificationRoute', () => {
    it('maps a course link to the native course screen', () => {
        expect(resolveNotificationRoute('/moje-kursy/abc-123')).toBe(
            '/kurs/abc-123',
        );
    });

    it('maps the course sub-screens the app actually has', () => {
        expect(resolveNotificationRoute('/moje-kursy/abc-123/jazdy')).toBe(
            '/kurs/abc-123/jazdy',
        );
        expect(resolveNotificationRoute('/moje-kursy/abc-123/wiadomosci')).toBe(
            '/kurs/abc-123/wiadomosci',
        );
    });

    it('maps a payment link to the native payment screen', () => {
        expect(resolveNotificationRoute('/platnosci/sess-9')).toBe(
            '/platnosc/sess-9',
        );
    });

    it('keeps the profile payments address as it is', () => {
        expect(resolveNotificationRoute('/profil/platnosci')).toBe(
            '/profil/platnosci',
        );
    });

    it('ignores query strings and trailing slashes', () => {
        expect(resolveNotificationRoute('/moje-kursy/abc-123/?from=push')).toBe(
            '/kurs/abc-123',
        );
    });

    it('returns null for destinations with no native screen', () => {
        // School panel and driver zone are web-only; a course sub-screen the app
        // does not have (formalnosci) must not be pushed either.
        expect(
            resolveNotificationRoute('/szkoly/osk-warszawa/lekcje'),
        ).toBeNull();
        expect(
            resolveNotificationRoute(
                '/strefa-kierowcy/po-zdaniu/przypomnienia',
            ),
        ).toBeNull();
        expect(
            resolveNotificationRoute('/moje-kursy/abc-123/formalnosci'),
        ).toBeNull();
    });

    it('returns null when there is no action url', () => {
        expect(resolveNotificationRoute(undefined)).toBeNull();
        expect(resolveNotificationRoute('')).toBeNull();
    });
});
