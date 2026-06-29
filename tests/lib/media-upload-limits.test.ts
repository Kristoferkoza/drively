import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    extractMediaUploadLimit,
    formatMediaUploadAvailability,
} from '@/lib/media-upload-limits';

describe('media upload limit helpers', () => {
    it('reads the media limit from the backend throttling payload', () => {
        const limit = extractMediaUploadLimit({
            detail: 'Limit zmiany został wykorzystany.',
            mediaLimit: {
                available: false,
                retryAfterSeconds: 3661,
                availableAt: null,
            },
        });

        assert.deepEqual(limit, {
            available: false,
            retryAfterSeconds: 3661,
            availableAt: null,
        });
    });

    it('ignores legacy root-level throttling fields', () => {
        const limit = extractMediaUploadLimit({
            detail: 'Limit zmiany został wykorzystany.',
            available: false,
            retryAfterSeconds: 3661,
            availableAt: null,
        });

        assert.equal(limit, null);
    });

    it('formats retry-after durations for friendly upload messages', () => {
        const label = formatMediaUploadAvailability({
            available: false,
            retryAfterSeconds: 3661,
            availableAt: null,
        });

        assert.equal(label, 'za ok. 1 godz. 2 min');
    });
});
