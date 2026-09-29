import { saveTokens } from '@/lib/auth/storage';
import { mockFetchJson } from '@/test';

import {
    driverZonePostSchema,
    fetchSavedMaterials,
    saveMaterial,
    unsaveMaterial,
} from './api';
import { isSavable } from './postMeta';

const POST_UUID = '744e45e1-7c53-4673-ad37-7cafdd5a5950';

// Trimmed from a live GET /api/v1/driver-zone/saved-materials/ answer.
const LIVE_SAVED_MATERIAL = {
    uuid: POST_UUID,
    kind: 'EDUCATIONAL_MATERIAL',
    kindLabel: 'Materiał edukacyjny',
    title: 'Pakiet premium: teoria i testy próbne kat. B',
    excerpt: 'Płatny pakiet powtórkowy z testami próbnymi.',
    materialTypeLabel: 'Kurs online',
    estimatedLearningMinutes: 120,
    licenseCategory: 'B',
    isSaved: true,
};

describe('fetchSavedMaterials', () => {
    it('reads the dedicated saved list, not a filter on the post list', async () => {
        // The backend has no `saved=1` parameter on /posts/: saved entries are
        // reachable only through this route. A filter that does not exist would
        // answer with the whole catalogue and read as "everything is saved".
        await saveTokens('access-1', 'refresh-1');
        const fetchMock = mockFetchJson({
            items: [LIVE_SAVED_MATERIAL],
            totalCount: 1,
        });

        const result = await fetchSavedMaterials();

        expect(fetchMock.mock.calls[0]?.[0]).toContain(
            '/api/v1/driver-zone/saved-materials/?limit=100',
        );
        expect(result.items[0]?.title).toBe(LIVE_SAVED_MATERIAL.title);
        expect(result.items[0]?.isSaved).toBe(true);
    });
});

describe('saveMaterial and unsaveMaterial', () => {
    it('POSTs to the material path to save', async () => {
        await saveTokens('access-1', 'refresh-1');
        const fetchMock = mockFetchJson({ ...LIVE_SAVED_MATERIAL });

        await saveMaterial(POST_UUID);

        expect(fetchMock.mock.calls[0]?.[0]).toContain(
            `/api/v1/driver-zone/posts/${POST_UUID}/saved-material/`,
        );
        expect(fetchMock.mock.calls[0]?.[1]?.method).toBe('POST');
    });

    it('DELETEs the same path to take it off the list', async () => {
        await saveTokens('access-1', 'refresh-1');
        // The real endpoint answers 204 with no body.
        const fetchMock = mockFetchJson(null, 204);

        await unsaveMaterial(POST_UUID);

        expect(fetchMock.mock.calls[0]?.[0]).toContain(
            `/api/v1/driver-zone/posts/${POST_UUID}/saved-material/`,
        );
        expect(fetchMock.mock.calls[0]?.[1]?.method).toBe('DELETE');
    });
});

describe('isSavable', () => {
    it('offers the button on a material', () => {
        expect(isSavable({ kind: 'EDUCATIONAL_MATERIAL' })).toBe(true);
    });

    it('withholds it on a legal update, which the endpoint answers 404 for', () => {
        // Verified against the running backend: POST saved-material/ on a
        // LEGAL_UPDATE uuid returns 404. The button would be an action that
        // cannot succeed, not a matter of taste.
        expect(isSavable({ kind: 'LEGAL_UPDATE' })).toBe(false);
        expect(isSavable({ kind: 'LEGAL_UPDATE' })).toBe(false);
    });
});

describe('isSaved', () => {
    it('reads the flag the backend sends', () => {
        expect(driverZonePostSchema.parse(LIVE_SAVED_MATERIAL).isSaved).toBe(
            true,
        );
    });

    it('reads a missing flag as not saved rather than dropping the entry', () => {
        // An older cached answer has no isSaved. A card missing from the list
        // is a worse failure than a bookmark that has to be tapped again.
        const { isSaved: _isSaved, ...withoutFlag } = LIVE_SAVED_MATERIAL;
        expect(driverZonePostSchema.parse(withoutFlag).isSaved).toBe(false);
    });
});
