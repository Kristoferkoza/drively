import { API_URL } from '@/lib/env';

import {
    catalogManifestSchema,
    downloadableFiles,
    questionsForLayer,
    totalBytesFor,
    type CatalogManifest,
} from './api';

function makeManifest(
    questions: CatalogManifest['questions'],
    layers?: Partial<CatalogManifest['layers']>,
): CatalogManifest {
    return {
        release: {
            version: '2026-07',
            publishedAt: '2026-07-01T00:00:00Z',
            sourceFileName: 'KATALOG_072026.xlsx',
        },
        licenseCategory: 'B',
        layers: {
            text: { questionCount: questions.length, bytes: 1_000_000 },
            images: { questionCount: 1, bytes: 100_000_000 },
            videos: { questionCount: 1, bytes: 400_000_000 },
            ...layers,
        },
        questions,
        exam: {
            blueprint: [{ scope: 'basic', points: 3, count: 10 }],
            totalSeconds: 1500,
            basicReadSeconds: 20,
            basicAnswerSeconds: 15,
            specialistTotalSeconds: 50,
            passScore: 68,
        },
        accessExpiresAt: null,
    };
}

function makeQuestion(
    id: string,
    mediaType: CatalogManifest['questions'][number]['mediaType'],
    { mediaBytes = 1000, mediaUrl = `/media/${id}.bin` } = {},
): CatalogManifest['questions'][number] {
    return {
        id,
        contentHash: `hash-${id}`,
        mediaUrl: mediaType ? mediaUrl : '',
        mediaType,
        mediaBytes: mediaType ? mediaBytes : 0,
    };
}

describe('questionsForLayer', () => {
    it('separates picture questions from clip questions', () => {
        const manifest = makeManifest([
            makeQuestion('a', 'image'),
            makeQuestion('b', 'video'),
            makeQuestion('c', ''),
        ]);

        expect(questionsForLayer(manifest, 'images').map((q) => q.id)).toEqual([
            'a',
        ]);
        expect(questionsForLayer(manifest, 'videos').map((q) => q.id)).toEqual([
            'b',
        ]);
    });
});

describe('downloadableFiles', () => {
    it('collects every file the chosen layers need', () => {
        const manifest = makeManifest([
            makeQuestion('a', 'image'),
            makeQuestion('b', 'video'),
        ]);

        expect(downloadableFiles(manifest, ['images', 'videos'])).toHaveLength(
            2,
        );
    });

    it('skips a question whose mobile variant has not been built yet', () => {
        // The backend reports an empty address and zero bytes until
        // build_theory_mobile_media has run. Offering it would download nothing
        // and then claim the question is available offline.
        const manifest = makeManifest([
            makeQuestion('built', 'image'),
            makeQuestion('pending', 'image', { mediaBytes: 0, mediaUrl: '' }),
        ]);

        expect(
            downloadableFiles(manifest, ['images']).map((q) => q.id),
        ).toEqual(['built']);
    });

    it('needs nothing when no media layer is chosen', () => {
        const manifest = makeManifest([makeQuestion('a', 'image')]);

        expect(downloadableFiles(manifest, [])).toEqual([]);
    });
});

describe('totalBytesFor', () => {
    it('always counts the text, which the user cannot opt out of', () => {
        const manifest = makeManifest([makeQuestion('a', 'image')]);

        expect(totalBytesFor(manifest, [])).toBe(1_000_000);
    });

    it('adds each chosen layer on top of the text', () => {
        const manifest = makeManifest([makeQuestion('a', 'image')]);

        expect(totalBytesFor(manifest, ['images'])).toBe(101_000_000);
        expect(totalBytesFor(manifest, ['images', 'videos'])).toBe(501_000_000);
    });
});

describe('manifest media addresses', () => {
    it('resolves a root-relative address against the API host', () => {
        // The backend answers "/media/..." because the web app proxies that path.
        // React Native has no origin to resolve it against, so downloading the
        // raw string fails and the whole offline feature is dead on a device.
        const parsed = catalogManifestSchema.parse(
            rawManifest([
                rawQuestion('a', '/media/theory/questions/a-mobile.webp'),
            ]),
        );

        expect(parsed.questions[0]?.mediaUrl).toBe(
            `${API_URL}/media/theory/questions/a-mobile.webp`,
        );
    });

    it('leaves an absolute address alone, because a CDN base is configurable', () => {
        const parsed = catalogManifestSchema.parse(
            rawManifest([
                rawQuestion('a', 'https://cdn.example.com/a-mobile.webp'),
            ]),
        );

        expect(parsed.questions[0]?.mediaUrl).toBe(
            'https://cdn.example.com/a-mobile.webp',
        );
    });

    it('keeps an unbuilt variant empty rather than pointing it at the API root', () => {
        const parsed = catalogManifestSchema.parse(
            rawManifest([rawQuestion('a', '')]),
        );

        expect(parsed.questions[0]?.mediaUrl).toBe('');
    });
});

function rawQuestion(id: string, mediaUrl: string) {
    return {
        id,
        contentHash: `hash-${id}`,
        mediaUrl,
        mediaType: mediaUrl ? 'image' : '',
        mediaBytes: mediaUrl ? 1000 : 0,
    };
}

function rawManifest(questions: unknown[]) {
    return {
        release: {
            version: '2026-07',
            publishedAt: null,
            sourceFileName: 'KATALOG_072026.xlsx',
        },
        licenseCategory: 'B',
        layers: {
            text: { questionCount: questions.length, bytes: 1000 },
            images: { questionCount: 1, bytes: 1000 },
            videos: { questionCount: 0, bytes: 0 },
        },
        questions,
        exam: {
            blueprint: [{ scope: 'basic', points: 3, count: 10 }],
            totalSeconds: 1500,
            basicReadSeconds: 20,
            basicAnswerSeconds: 15,
            specialistTotalSeconds: 50,
            passScore: 68,
        },
        accessExpiresAt: null,
    };
}
