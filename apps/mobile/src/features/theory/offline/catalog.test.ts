import type { CatalogBundle } from './api';
import { buildOfflineCatalog, gradeOfflineAnswer, sample } from './catalog';
import type { OfflineState } from './storage';

// The package reader owns no native code, but it imports the module that does.
jest.mock('expo-file-system', () => ({
    Directory: class {},
    File: class {},
    Paths: { document: '/documents' },
}));

const EXAM_RULES: OfflineState['exam'] = {
    blueprint: [{ scope: 'basic', points: 3, count: 10 }],
    totalSeconds: 1500,
    basicReadSeconds: 20,
    basicAnswerSeconds: 15,
    specialistTotalSeconds: 50,
    passScore: 68,
};

const STATE: OfflineState = {
    releaseVersion: '2026-07',
    downloadedAt: '2026-08-20T09:00:00.000Z',
    layers: ['images'],
    accessExpiresAt: null,
    highestSeenAt: '2026-08-20T09:00:00.000Z',
    exam: EXAM_RULES,
};

function makeQuestion(
    id: string,
    overrides: Partial<CatalogBundle['questions'][number]> = {},
): CatalogBundle['questions'][number] {
    return {
        id,
        contentHash: `hash-${id}`,
        scope: 'basic',
        points: 1,
        category: 'road-signs-and-signals',
        text: `Pytanie ${id}`,
        correctAnswer: 'YES',
        explanation: 'Bo tak stanowi przepis.',
        mediaType: '',
        mediaUrl: '',
        mediaBytes: 0,
        options: [
            { key: 'YES', label: 'Tak', order: 0 },
            { key: 'NO', label: 'Nie', order: 1 },
        ],
        ...overrides,
    };
}

function makeBundle(questions: CatalogBundle['questions']): CatalogBundle {
    return {
        release: {
            version: '2026-07',
            publishedAt: '2026-07-01T00:00:00Z',
            sourceFileName: 'KATALOG_072026.xlsx',
        },
        licenseCategory: 'B',
        questions,
    };
}

describe('buildOfflineCatalog', () => {
    it('leaves out a question whose material was not downloaded', () => {
        const bundle = makeBundle([
            makeQuestion('text-only'),
            makeQuestion('with-clip', {
                mediaType: 'video',
                mediaUrl: 'https://api.example/media/clip.mp4',
                mediaBytes: 400_000,
            }),
        ]);

        const catalog = buildOfflineCatalog(bundle, STATE, () => null);

        expect(
            catalog.questions.map((question) => question.sourceQuestionId),
        ).toEqual(['text-only']);
    });

    it('points a downloaded question at the file on this device', () => {
        const bundle = makeBundle([
            makeQuestion('with-picture', {
                mediaType: 'image',
                mediaUrl: 'https://api.example/media/sign.webp',
                mediaBytes: 100_000,
            }),
        ]);

        const catalog = buildOfflineCatalog(
            bundle,
            STATE,
            () => 'file:///documents/theory-offline/B/media/sign.webp',
        );

        expect(catalog.questions[0].media).toEqual({
            type: 'image',
            url: 'file:///documents/theory-offline/B/media/sign.webp',
            alt: 'Materiał do pytania with-picture',
        });
    });

    it('orders the answer options the way the catalog declares them', () => {
        const bundle = makeBundle([
            makeQuestion('shuffled', {
                options: [
                    { key: 'C', label: 'Trzecia', order: 2 },
                    { key: 'A', label: 'Pierwsza', order: 0 },
                    { key: 'B', label: 'Druga', order: 1 },
                ],
            }),
        ]);

        const catalog = buildOfflineCatalog(bundle, STATE, () => null);

        expect(
            catalog.questions[0].options.map((option) => option.key),
        ).toEqual(['A', 'B', 'C']);
    });

    it('carries the release and the exam rules the download came with', () => {
        const catalog = buildOfflineCatalog(
            makeBundle([makeQuestion('a')]),
            STATE,
            () => null,
        );

        expect(catalog.releaseVersion).toBe('2026-07');
        expect(catalog.downloadedAt).toBe(STATE.downloadedAt);
        expect(catalog.exam).toEqual(EXAM_RULES);
    });
});

describe('gradeOfflineAnswer', () => {
    const [question] = buildOfflineCatalog(
        makeBundle([makeQuestion('a')]),
        STATE,
        () => null,
    ).questions;

    it('marks the catalog answer correct and explains it', () => {
        const result = gradeOfflineAnswer(
            question,
            'YES',
            new Date('2026-08-21T10:00:00.000Z'),
        );

        expect(result).toMatchObject({
            sourceQuestionId: 'a',
            isCorrect: true,
            correctAnswer: 'YES',
            explanation: 'Bo tak stanowi przepis.',
            answeredAt: '2026-08-21T10:00:00.000Z',
        });
    });

    it('marks any other answer wrong', () => {
        expect(gradeOfflineAnswer(question, 'NO').isCorrect).toBe(false);
    });
});

describe('sample', () => {
    it('never draws the same item twice', () => {
        const drawn = sample([1, 2, 3, 4, 5], 5, () => 0.99);

        expect([...drawn].sort()).toEqual([1, 2, 3, 4, 5]);
    });

    it('gives back everything it has when asked for more', () => {
        expect(sample([1, 2], 10)).toHaveLength(2);
    });
});
