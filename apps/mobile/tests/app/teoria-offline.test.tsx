import { userEvent } from '@testing-library/react-native';

import { fetchLicenseCategories } from '@/features/theory/api';
import {
    fetchCatalogManifest,
    type CatalogBundle,
    type CatalogManifest,
    type ExamRules,
} from '@/features/theory/offline/api';
import {
    createDownloadHandle,
    downloadCatalog,
    missingBytesFor,
} from '@/features/theory/offline/download';
import {
    availableDiskSpace,
    downloadedBytes,
    readBundle,
    readState,
    type OfflineState,
} from '@/features/theory/offline/storage';
import { applyManifest } from '@/features/theory/offline/sync';
import { renderWithProviders, screen, waitFor } from '@/test';

import TheoryOfflineScreen from '../../app/(app)/(tabs)/teoria/offline';

/**
 * What the offline download screen owes the learner, asserted against the
 * screen itself.
 *
 * Two of these are regressions the rebuild introduced and this file pins so
 * they cannot come back: a paused download reopened with its layers forgotten
 * (the button offered to finish it and then wrote the package off as complete
 * without the films), and the new-release notice disappearing whenever access
 * had lapsed, which is the one state where somebody is most likely to spend
 * hundreds of megabytes for nothing. The rest is what `LayerRow` and
 * `CatalogUpdateNotice` used to render before they were folded in here.
 *
 * The disk and the network are mocked at the module boundary; everything the
 * screen decides for itself (which layers are ticked, which sentence is shown,
 * what the button says) runs for real.
 */
jest.mock('expo-router', () => ({
    Stack: { Screen: () => null },
    useLocalSearchParams: () => ({ licenseCategory: 'B' }),
}));

jest.mock('@/features/theory/api', () => ({
    ...jest.requireActual('@/features/theory/api'),
    fetchLicenseCategories: jest.fn(),
}));

jest.mock('@/features/theory/offline/api', () => ({
    fetchCatalogManifest: jest.fn(),
}));

jest.mock('@/features/theory/offline/storage', () => ({
    availableDiskSpace: jest.fn(),
    deleteDownload: jest.fn(),
    downloadedBytes: jest.fn(),
    readBundle: jest.fn(),
    readState: jest.fn(),
}));

jest.mock('@/features/theory/offline/download', () => ({
    createDownloadHandle: jest.fn(),
    downloadCatalog: jest.fn(),
    missingBytesFor: jest.fn(),
}));

jest.mock('@/features/theory/offline/sync', () => ({
    applyManifest: jest.fn(),
}));

const DAY_MS = 24 * 60 * 60 * 1000;
const daysAgo = (days: number) =>
    new Date(Date.now() - days * DAY_MS).toISOString();
const daysAhead = (days: number) =>
    new Date(Date.now() + days * DAY_MS).toISOString();

const EXAM: ExamRules = {
    blueprint: [{ scope: 'basic', points: 1, count: 20 }],
    totalSeconds: 1500,
    basicReadSeconds: 20,
    basicAnswerSeconds: 15,
    specialistTotalSeconds: 50,
    passScore: 68,
};

const manifest = (
    overrides: Partial<CatalogManifest> = {},
): CatalogManifest => ({
    release: { version: '2026.1', publishedAt: '2026-03-12T00:00:00+01:00' },
    licenseCategory: 'B',
    layers: {
        text: { questionCount: 2137, bytes: 4_000_000 },
        images: { questionCount: 900, bytes: 120_000_000 },
        videos: { questionCount: 302, bytes: 400_000_000 },
    },
    questions: [
        {
            id: 'q1',
            contentHash: 'h1',
            mediaUrl: '',
            mediaType: '',
            mediaBytes: 0,
        },
    ],
    exam: EXAM,
    accessExpiresAt: daysAhead(60),
    ...overrides,
});

const state = (overrides: Partial<OfflineState> = {}): OfflineState => ({
    releaseVersion: '2026.1',
    downloadedAt: daysAgo(3),
    lastContactAt: daysAgo(1),
    layers: ['images'],
    complete: true,
    accessExpiresAt: daysAhead(60),
    highestSeenAt: daysAgo(1),
    exam: EXAM,
    ...overrides,
});

/** The package on disk, as `countCatalogChanges` compares it to a manifest. */
const bundle = (): CatalogBundle => ({
    release: { version: '2026.1', publishedAt: null },
    licenseCategory: 'B',
    questions: [
        {
            id: 'q1',
            contentHash: 'h1',
            scope: 'basic',
            points: 1,
            category: 'przepisy',
            text: 'Czy w tej sytuacji wolno kontynuować jazdę?',
            correctAnswer: 'T',
            explanation: '',
            mediaType: '',
            mediaUrl: '',
            mediaBytes: 0,
            options: [{ key: 'T', label: 'Tak', order: 0 }],
        },
    ],
});

const show = ({
    stored = null,
    catalog = manifest(),
}: {
    stored?: OfflineState | null;
    catalog?: CatalogManifest;
} = {}) => {
    jest.mocked(fetchLicenseCategories).mockResolvedValue([
        { code: 'B', name: 'Kategoria B', order: 1 },
    ]);
    jest.mocked(fetchCatalogManifest).mockResolvedValue(catalog);
    jest.mocked(readState).mockReturnValue(stored);
    jest.mocked(readBundle).mockReturnValue(bundle());
    jest.mocked(applyManifest).mockReturnValue({ state: stored, withdrawn: 0 });
    jest.mocked(downloadedBytes).mockReturnValue(150_000_000);
    jest.mocked(availableDiskSpace).mockReturnValue(8_000_000_000);
    jest.mocked(missingBytesFor).mockReturnValue(100_000_000);
    jest.mocked(createDownloadHandle).mockReturnValue({
        pause: jest.fn(),
        isPaused: () => false,
    });
    jest.mocked(downloadCatalog).mockResolvedValue('completed');
    renderWithProviders(<TheoryOfflineScreen />);
};

describe('theory offline download screen', () => {
    it('offers the questions and the pictures, not the films, on a first visit', async () => {
        show();

        expect(
            await screen.findByRole('button', { name: 'Pobierz na telefon' }),
        ).toBeTruthy();
        expect(screen.getByLabelText(/^Zdjęcia do pytań/)).toBeChecked();
        expect(screen.getByLabelText(/^Filmy do pytań/)).not.toBeChecked();
    });

    it('names the count and the size of every layer', async () => {
        show();

        expect(
            await screen.findByLabelText(
                'Pytania i odpowiedzi, 2137 pytań, 4 MB',
            ),
        ).toBeTruthy();
        expect(
            screen.getByLabelText('Zdjęcia do pytań, 900 pytań, 114 MB'),
        ).toBeTruthy();
        expect(
            screen.getByLabelText('Filmy do pytań, 302 pytania, 381 MB'),
        ).toBeTruthy();
    });

    it('states the size of the catalog the manifest declares', async () => {
        show();

        // The header's most authoritative slot carries the manifest's own
        // number, not one this screen worked out from the layers.
        expect(await screen.findByText('2137')).toBeTruthy();
    });

    // The defect this file exists for: a download paused with the films ticked
    // came back with them unticked, so "Dokończ pobieranie" fetched the images
    // again, wrote the package off as complete, and the films were never
    // mentioned again.
    it('finishes a paused download with the layers it was started with', async () => {
        show({
            stored: state({ layers: ['images', 'videos'], complete: false }),
        });

        const films = await screen.findByLabelText(/^Filmy do pytań/);
        expect(films).toBeChecked();

        await userEvent.press(
            screen.getByRole('button', { name: 'Dokończ pobieranie' }),
        );

        await waitFor(() =>
            expect(downloadCatalog).toHaveBeenCalledWith(
                expect.objectContaining({ layers: ['images', 'videos'] }),
            ),
        );
    });

    it('downloads what the learner unticks out of a paused download', async () => {
        show({
            stored: state({ layers: ['images', 'videos'], complete: false }),
        });

        await userEvent.press(await screen.findByLabelText(/^Filmy do pytań/));
        await userEvent.press(
            screen.getByRole('button', { name: 'Dokończ pobieranie' }),
        );

        await waitFor(() =>
            expect(downloadCatalog).toHaveBeenCalledWith(
                expect.objectContaining({ layers: ['images'] }),
            ),
        );
    });

    // The second defect: the notice was rendered only when access was valid, so
    // the one person who cannot study from the download was also the one told
    // nothing about what a hundreds-of-megabytes update would change.
    it('names the new release even when access has lapsed', async () => {
        const expiredAt = daysAgo(5);
        show({
            stored: state({
                accessExpiresAt: expiredAt,
                highestSeenAt: daysAgo(5),
                lastContactAt: daysAgo(5),
            }),
            catalog: manifest({
                release: {
                    version: '2026.2',
                    publishedAt: '2026-03-12T00:00:00+01:00',
                },
                accessExpiresAt: expiredAt,
                questions: [
                    {
                        id: 'q1',
                        contentHash: 'h1',
                        mediaUrl: '',
                        mediaType: '',
                        mediaBytes: 0,
                    },
                    {
                        id: 'q2',
                        contentHash: 'h2',
                        mediaUrl: '',
                        mediaType: '',
                        mediaBytes: 0,
                    },
                ],
            }),
        });

        expect(
            await screen.findByText(
                'Dostęp wygasł. Odnów subskrypcję, żeby uczyć się dalej. Pobrane pliki zostają na telefonie.',
            ),
        ).toBeTruthy();
        expect(
            screen.getByText(
                'Jest nowsze wydanie katalogu: 2026.2 z 12.03.2026',
            ),
        ).toBeTruthy();
        expect(
            screen.getByText(
                'Różnica wobec pobranej bazy: 1 pytanie (nowe: 1).',
            ),
        ).toBeTruthy();
    });

    it('says how long a valid download may still be used', async () => {
        show({ stored: state() });

        expect(
            await screen.findByRole('button', { name: 'Zaktualizuj bazę' }),
        ).toBeTruthy();
        expect(
            screen.getByText(/^Nauka bez internetu działa do /),
        ).toBeTruthy();
        // The offer to free space reports the bytes it would free, and the
        // screen only knows those once it has measured the directory.
        expect(
            await screen.findByRole('button', {
                name: 'Usuń pobraną bazę (143 MB)',
            }),
        ).toBeTruthy();
    });
});
