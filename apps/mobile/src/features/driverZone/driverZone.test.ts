import {
    buildDriverZonePostsPath,
    driverZonePostSchema,
    type DriverZonePost,
} from './api';
import {
    describePostMeta,
    postColumnLabel,
    scanValue,
    spokenLabel,
    supportingLine,
} from './postMeta';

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

const post = (overrides: Partial<DriverZonePost>): DriverZonePost =>
    driverZonePostSchema.parse({ ...LIVE_LEGAL_UPDATE, ...overrides });

const material = (overrides: Partial<DriverZonePost> = {}): DriverZonePost =>
    post({
        kind: 'EDUCATIONAL_MATERIAL',
        materialTypeLabel: 'Kurs online',
        estimatedLearningMinutes: 120,
        ...overrides,
    });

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
        const parsed = driverZonePostSchema.parse(LIVE_LEGAL_UPDATE);

        expect(parsed.title).toBe(LIVE_LEGAL_UPDATE.title);
        expect(parsed.kindLabel).toBe('Aktualność prawna');
        expect(parsed.effectiveFrom).toBe('2026-08-07');
        expect(parsed.legalImpactLevelLabel).toBe('Ważna dla kursantów');
    });

    it('drops the fields that belong to the editorial desk', () => {
        const parsed = driverZonePostSchema.parse(LIVE_LEGAL_UPDATE);

        expect(parsed).not.toHaveProperty('summaryForSchools');
        expect(parsed).not.toHaveProperty('employerVerificationStatus');
        expect(parsed).not.toHaveProperty('priceAmount');
    });

    it('refuses an entry with no uuid rather than rendering a row that opens nothing', () => {
        const { uuid: _uuid, ...withoutUuid } = LIVE_LEGAL_UPDATE;
        expect(() => driverZonePostSchema.parse(withoutUuid)).toThrow();
    });
});

describe('postColumnLabel', () => {
    it('names the date column, because a bare date does not say which date it is', () => {
        expect(postColumnLabel('LEGAL_UPDATE')).toBe('Obowiązuje od');
    });

    it('names the duration column', () => {
        expect(postColumnLabel('EDUCATIONAL_MATERIAL')).toBe('Czas');
    });
});

describe('scanValue', () => {
    it('answers "from when" for a legal update', () => {
        expect(scanValue(post({ kind: 'LEGAL_UPDATE' }))).toBe('07.08.2026');
    });

    it('answers "how long" for a material, not "from when"', () => {
        // A material carries no effectiveFrom, and even if one leaked in it is
        // not what somebody choosing a material is asking.
        expect(scanValue(material({ effectiveFrom: '2026-08-07' }))).toBe(
            '120 min',
        );
    });

    it('is empty when the entry has no such fact, rather than a dangling unit', () => {
        expect(scanValue(material({ estimatedLearningMinutes: null }))).toBe(
            '',
        );
        expect(scanValue(post({ effectiveFrom: null }))).toBe('');
    });
});

describe('supportingLine', () => {
    // On a list where every entry changes the law, the impact level is the only
    // thing that ranks them: without it the reader gets a date and a name.
    it('leads a legal update with its impact level, then the author', () => {
        expect(supportingLine(post({ kind: 'LEGAL_UPDATE' }))).toBe(
            'Ważna dla kursantów · Redakcja Drively',
        );
    });

    it('leaves out an impact level the backend did not send', () => {
        expect(
            supportingLine(
                post({ kind: 'LEGAL_UPDATE', legalImpactLevelLabel: '' }),
            ),
        ).toBe('Redakcja Drively');
    });

    it('carries a material type and category, and not the duration twice', () => {
        // The duration has a column of its own, so repeating it under the title
        // would spend a line saying what the row already says.
        expect(supportingLine(material())).toBe('Kurs online · kat. B');
    });

    it('leaves out a part it has no value for instead of an empty separator', () => {
        expect(
            supportingLine(
                material({
                    materialTypeLabel: 'Artykuł',
                    licenseCategory: '',
                }),
            ),
        ).toBe('Artykuł');
    });
});

describe('describePostMeta', () => {
    it('names the date for a legal update, having no column header over it', () => {
        expect(describePostMeta(post({ kind: 'LEGAL_UPDATE' }))).toBe(
            'Obowiązuje od 07.08.2026 · Ważna dla kursantów · Redakcja Drively',
        );
    });

    it('leads with the duration for a material and does not label it', () => {
        // The scanned fact leads in both shapes, so the sentence and the column
        // agree. '120 min' already says which quantity it is, so unlike a date
        // it does not need the column label spelled out in front of it.
        expect(
            describePostMeta(material({ effectiveFrom: '2026-08-07' })),
        ).toBe('120 min · Kurs online · kat. B');
    });

    it('leaves out a part it has no value for instead of an empty separator', () => {
        expect(
            describePostMeta(
                material({
                    materialTypeLabel: 'Artykuł',
                    estimatedLearningMinutes: null,
                    licenseCategory: '',
                }),
            ),
        ).toBe('Artykuł');
    });
});

describe('spokenLabel', () => {
    it('reads the column value out loud, because a header is not read per row', () => {
        expect(spokenLabel(post({ kind: 'LEGAL_UPDATE' }), false)).toBe(
            'Nowe zasady dokumentów wymaganych przed egzaminem WORD · Obowiązuje od 07.08.2026 · Ważna dla kursantów · Redakcja Drively',
        );
    });

    it('announces the saved mark only when the entry shows it', () => {
        // The caller passes the same boolean it draws the mark from. A screen
        // reader naming a state nothing on screen shows is the defect this
        // argument exists to make impossible.
        const saved = material({ isSaved: true });

        expect(spokenLabel(saved, true)).toContain('Zapisane');
        expect(spokenLabel(saved, false)).not.toContain('Zapisane');
    });
});
