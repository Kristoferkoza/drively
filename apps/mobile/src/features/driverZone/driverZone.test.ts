import {
    buildDriverZonePostsPath,
    driverZonePostSchema,
    type DriverZonePost,
} from './api';
import { describePostMeta, isLockedMaterial } from './postMeta';

// Trimmed from a live GET /api/v1/driver-zone/posts/?kind=LEGAL_UPDATE answer.
// The real one carries 102 fields per entry; the ones below are the subset this
// app reads plus a few of the ones it deliberately does not, so the schema is
// exercised against what actually arrives rather than against itself.
const LIVE_LEGAL_UPDATE = {
    uuid: '8e53f6b7-5d8f-49d2-a975-9b713810d973',
    kind: 'LEGAL_UPDATE',
    kindLabel: 'Aktualność prawna',
    title: 'Nowe zasady dokumentów wymaganych przed egzaminem WORD',
    excerpt: 'Krótki przegląd dokumentów przed zapisem na egzamin.',
    content: 'Przed zapisem na egzamin państwowy kursant powinien...',
    authorName: 'Redakcja Drively',
    organizationName: 'Drively',
    legalImpactLevel: 'IMPORTANT_FOR_LEARNERS',
    legalImpactLevelLabel: 'Ważna dla kursantów',
    effectiveFrom: '2026-08-07',
    licenseCategory: 'B',
    materialType: '',
    materialTypeLabel: '',
    estimatedLearningMinutes: null,
    publishedAt: '2026-07-31T17:56:50.893674+02:00',
    // Not the phone's business: moderation, employer verification, pricing.
    employerVerificationStatus: '',
    summaryForSchools: 'Warto przypomnieć kursantom o kontroli danych.',
    priceAmount: null,
    commercialLabel: '',
};

describe('buildDriverZonePostsPath', () => {
    it('asks for one kind, newest first, at the shared page limit', () => {
        expect(buildDriverZonePostsPath('EDUCATIONAL_MATERIAL')).toBe(
            '/api/v1/driver-zone/posts/?limit=100&kind=EDUCATIONAL_MATERIAL&sort=NEWEST',
        );
    });

    it('sends the search phrase to the backend', () => {
        expect(buildDriverZonePostsPath('LEGAL_UPDATE', 'egzamin')).toContain(
            'search=egzamin',
        );
    });

    it('omits an empty or whitespace-only phrase instead of sending search=', () => {
        // An empty parameter is not the same request as no parameter, and the
        // list is capped at a hundred rows: a search that silently narrows to
        // nothing would read as "there are no legal updates".
        expect(buildDriverZonePostsPath('LEGAL_UPDATE', '   ')).not.toContain(
            'search',
        );
        expect(buildDriverZonePostsPath('LEGAL_UPDATE', '')).not.toContain(
            'search',
        );
    });
});

describe('driverZonePostSchema', () => {
    it('keeps what a reader needs from the live payload', () => {
        const post = driverZonePostSchema.parse(LIVE_LEGAL_UPDATE);

        expect(post.title).toBe(LIVE_LEGAL_UPDATE.title);
        expect(post.kindLabel).toBe('Aktualność prawna');
        expect(post.effectiveFrom).toBe('2026-08-07');
        expect(post.legalImpactLevelLabel).toBe('Ważna dla kursantów');
    });

    it('drops the fields that belong to the editorial desk', () => {
        const post = driverZonePostSchema.parse(LIVE_LEGAL_UPDATE);

        expect(post).not.toHaveProperty('summaryForSchools');
        expect(post).not.toHaveProperty('employerVerificationStatus');
        expect(post).not.toHaveProperty('priceAmount');
    });

    it('refuses an entry with no uuid rather than rendering a row that opens nothing', () => {
        const { uuid: _uuid, ...withoutUuid } = LIVE_LEGAL_UPDATE;
        expect(() => driverZonePostSchema.parse(withoutUuid)).toThrow();
    });
});

describe('describePostMeta', () => {
    const post = (overrides: Partial<DriverZonePost>): DriverZonePost =>
        driverZonePostSchema.parse({ ...LIVE_LEGAL_UPDATE, ...overrides });

    it('answers "from when" for a legal update', () => {
        expect(describePostMeta(post({ kind: 'LEGAL_UPDATE' }))).toBe(
            'Obowiązuje od 07.08.2026 · Redakcja Drively',
        );
    });

    it('answers "how long" for a material, not "from when"', () => {
        const material = post({
            kind: 'EDUCATIONAL_MATERIAL',
            materialTypeLabel: 'Kurs online',
            estimatedLearningMinutes: 120,
            // A material carries no effectiveFrom, and even if one leaked in it
            // is not what somebody choosing a material is asking.
            effectiveFrom: '2026-08-07',
        });

        expect(describePostMeta(material)).toBe(
            'Kurs online · 120 min · kat. B',
        );
    });

    it('leaves out a part it has no value for instead of an empty separator', () => {
        const material = post({
            kind: 'EDUCATIONAL_MATERIAL',
            materialTypeLabel: 'Artykuł',
            estimatedLearningMinutes: null,
            licenseCategory: '',
        });

        expect(describePostMeta(material)).toBe('Artykuł');
    });
});

describe('isLockedMaterial', () => {
    it('is locked only when payment is required and access is missing', () => {
        expect(
            isLockedMaterial({ requiresPayment: true, hasAccess: false }),
        ).toBe(true);
    });

    it('is not locked for a reader who already has access', () => {
        // The backend answers hasAccess: true for a bought material and for a
        // premium reader. Reading requiresPayment alone would put a "materiał
        // płatny, kup w panelu" notice under content they paid for.
        expect(
            isLockedMaterial({ requiresPayment: true, hasAccess: true }),
        ).toBe(false);
    });

    it('is not locked for a free entry', () => {
        expect(
            isLockedMaterial({ requiresPayment: false, hasAccess: true }),
        ).toBe(false);
    });
});
