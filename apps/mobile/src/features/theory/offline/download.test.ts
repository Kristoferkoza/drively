import type { CatalogBundle, CatalogManifest } from './api';
import { removeWithdrawnQuestions } from './download';

jest.mock('expo-file-system', () => ({
    Directory: class {},
    File: class {},
    Paths: { document: '/documents' },
}));

// The package is a file; here it is one object, so the test is about which
// questions survive rather than about the filesystem.
jest.mock('./storage', () => {
    const state: { bundle: unknown } = { bundle: null };
    return {
        __state: state,
        readBundle: () => state.bundle,
        writeBundle: (_code: string, bundle: unknown) => {
            state.bundle = bundle;
        },
        orphanMediaFiles: () => [],
        mediaFile: () => ({}),
        prepareDirectories: () => {},
        writeState: () => {},
    };
});

jest.mock('./catalog', () => ({ forgetCachedCatalog: jest.fn() }));

const storage = jest.requireMock('./storage') as {
    __state: { bundle: CatalogBundle | null };
};

const CODE = 'B';

function bundleWith(ids: string[]): CatalogBundle {
    return {
        release: {
            version: '2026-07',
            publishedAt: '2026-07-01T00:00:00Z',
            sourceFileName: 'KATALOG_072026.xlsx',
        },
        licenseCategory: CODE,
        questions: ids.map((id) => ({
            id,
            contentHash: `hash-${id}`,
            scope: 'basic' as const,
            points: 1,
            category: 'road-rules',
            text: `Pytanie ${id}`,
            correctAnswer: 'YES',
            explanation: '',
            mediaType: '' as const,
            mediaUrl: '',
            mediaBytes: 0,
            options: [
                { key: 'YES', label: 'Tak', order: 0 },
                { key: 'NO', label: 'Nie', order: 1 },
            ],
        })),
    };
}

function manifestWith(ids: string[]): CatalogManifest {
    return {
        release: {
            version: '2026-09',
            publishedAt: '2026-09-01T00:00:00Z',
            sourceFileName: 'KATALOG_092026.xlsx',
        },
        licenseCategory: CODE,
        layers: {
            text: { questionCount: ids.length, bytes: 1000 },
            images: { questionCount: 0, bytes: 0 },
            videos: { questionCount: 0, bytes: 0 },
        },
        questions: ids.map((id) => ({
            id,
            contentHash: `hash-${id}`,
            mediaUrl: '',
            mediaType: '' as const,
            mediaBytes: 0,
        })),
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

beforeEach(() => {
    storage.__state.bundle = null;
});

describe('removeWithdrawnQuestions', () => {
    it('drops a text-only question the manifest stopped declaring', () => {
        storage.__state.bundle = bundleWith(['a', 'withdrawn', 'b']);

        const dropped = removeWithdrawnQuestions(
            CODE,
            manifestWith(['a', 'b']),
        );

        expect(dropped).toBe(1);
        expect(
            storage.__state.bundle?.questions.map((question) => question.id),
        ).toEqual(['a', 'b']);
    });

    it('leaves the package alone when nothing was withdrawn', () => {
        const original = bundleWith(['a', 'b']);
        storage.__state.bundle = original;

        expect(removeWithdrawnQuestions(CODE, manifestWith(['a', 'b']))).toBe(
            0,
        );
        // Same object: an untouched package must not be rewritten to disk.
        expect(storage.__state.bundle).toBe(original);
    });

    it('does nothing when this device has no package', () => {
        expect(removeWithdrawnQuestions(CODE, manifestWith(['a']))).toBe(0);
    });
});
