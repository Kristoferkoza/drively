import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { resolveNotificationRoute } from './actionRoute';

// Every web page a backend action link may open, the list the backend and web
// tests check too.
const WEB_ROUTES = JSON.parse(
    readFileSync(
        join(
            __dirname,
            '..',
            '..',
            '..',
            '..',
            'backend',
            'tests',
            'web_routes.json',
        ),
        'utf8',
    ),
) as string[];

// Destinations with no native screen, each for a reason; a new one has to be
// mapped or added here, so a student link cannot fall out unnoticed.
const WEB_ONLY: Record<string, string> = {
    '/platnosci/reklamacje': 'the support queue, not a student screen',
    '/strefa-kierowcy/po-zdaniu/przypomnienia':
        'reminder settings live on the web',
    '/szkoly': 'the public school search, off in the pilot',
    '/szkoly/{schoolSlug}': 'a public school profile, found by slug',
};
// The school panel: staff links stay on the web.
const SCHOOL_PANEL = /^\/szkoly\/\{schoolSlug\}\//;

const templates = WEB_ROUTES.map((entry) => entry.split('?')[0] ?? entry);
const sample = (template: string) => template.replace(/\{[^}]+\}/g, 'sample-1');

describe('resolveNotificationRoute', () => {
    it('opens a native screen for every student link the backend sends', () => {
        const unmapped = templates.filter(
            (template) =>
                !(template in WEB_ONLY) &&
                !SCHOOL_PANEL.test(template) &&
                resolveNotificationRoute(sample(template)) === null,
        );

        expect(unmapped).toEqual([]);
    });

    it('lists as web-only only links that exist and have no screen', () => {
        for (const template of Object.keys(WEB_ONLY)) {
            expect(templates).toContain(template);
            expect(resolveNotificationRoute(sample(template))).toBeNull();
        }
    });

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
        expect(resolveNotificationRoute('/moje-kursy/abc-123/egzaminy')).toBe(
            '/kurs/abc-123/egzaminy',
        );
    });

    it('maps a payment link to the native payment screen', () => {
        expect(resolveNotificationRoute('/platnosci/sess-9')).toBe(
            '/platnosc/sess-9',
        );
    });

    it('keeps the profile addresses the app shares with the web', () => {
        expect(resolveNotificationRoute('/profil/platnosci')).toBe(
            '/profil/platnosci',
        );
        expect(resolveNotificationRoute('/profil/preferencje')).toBe(
            '/profil/preferencje',
        );
    });

    it('opens a driver zone news post and a material on the post screen', () => {
        expect(
            resolveNotificationRoute('/strefa-kierowcy/aktualnosci/post-1'),
        ).toBe('/strefa-kierowcy/post-1');
        expect(
            resolveNotificationRoute('/strefa-kierowcy/materialy/post-2'),
        ).toBe('/strefa-kierowcy/post-2');
        expect(
            resolveNotificationRoute(
                '/strefa-kierowcy/aktualnosci?kategoria=B',
            ),
        ).toBe('/strefa-kierowcy/aktualnosci');
    });

    it('ignores query strings and trailing slashes', () => {
        expect(resolveNotificationRoute('/moje-kursy/abc-123/?from=push')).toBe(
            '/kurs/abc-123',
        );
    });

    it('returns null for destinations with no native screen', () => {
        expect(
            resolveNotificationRoute('/szkoly/osk-warszawa/lekcje'),
        ).toBeNull();
        expect(
            resolveNotificationRoute(
                '/strefa-kierowcy/po-zdaniu/przypomnienia',
            ),
        ).toBeNull();
        expect(
            resolveNotificationRoute('/moje-kursy/abc-123/nieistniejaca'),
        ).toBeNull();
        // A sibling of the payment page, which would otherwise read as a payment id.
        expect(
            resolveNotificationRoute('/platnosci/reklamacje?status=NEW'),
        ).toBeNull();
    });

    it('returns null when there is no action url', () => {
        expect(resolveNotificationRoute(undefined)).toBeNull();
        expect(resolveNotificationRoute('')).toBeNull();
    });
});
