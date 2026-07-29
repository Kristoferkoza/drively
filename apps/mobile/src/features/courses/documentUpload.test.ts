import { ApiError } from '@/lib/api/client';

import {
    MAX_UPLOAD_BYTES,
    PermissionDeniedError,
    isTooLarge,
    uploadErrorMessage,
} from './documentUpload';

const picked = (size: number | null) => ({
    uri: 'file:///tmp/doc.jpg',
    name: 'doc.jpg',
    mimeType: 'image/jpeg',
    size,
});

describe('isTooLarge', () => {
    it('stops a photo above the backend cap before it is sent', () => {
        // A rejected upload still spends one of the learner's throttled
        // attempts, so the check has to happen on the phone.
        expect(isTooLarge(picked(MAX_UPLOAD_BYTES + 1))).toBe(true);
        expect(isTooLarge(picked(MAX_UPLOAD_BYTES))).toBe(false);
    });

    it('lets an unknown size through rather than guessing', () => {
        // Some platforms report no fileSize; refusing on a missing number would
        // block a perfectly good document.
        expect(isTooLarge(picked(null))).toBe(false);
    });
});

describe('uploadErrorMessage', () => {
    it('surfaces the field error DRF actually sends', () => {
        // The upload serializer answers with {"file": [...]}, not {"detail"},
        // so the generic client message would hide the only useful sentence.
        const error = new ApiError(400, 'Błąd żądania.', {
            file: ['Plik dokumentu może mieć maksymalnie 10 MB.'],
        });

        expect(uploadErrorMessage(error)).toBe(
            'Plik dokumentu może mieć maksymalnie 10 MB.',
        );
    });

    it('falls back to the response detail when there is no field error', () => {
        const error = new ApiError(429, 'Za dużo prób. Spróbuj później.', {
            detail: 'Za dużo prób. Spróbuj później.',
        });

        expect(uploadErrorMessage(error)).toBe(
            'Za dużo prób. Spróbuj później.',
        );
    });

    it('explains a refused permission instead of blaming the upload', () => {
        expect(uploadErrorMessage(new PermissionDeniedError('camera'))).toMatch(
            /aparatu/,
        );
        expect(
            uploadErrorMessage(new PermissionDeniedError('library')),
        ).toMatch(/zdjęć/);
    });

    it('has something to say about an error it has never seen', () => {
        expect(uploadErrorMessage(new Error('boom'))).toMatch(/Spróbuj/);
    });
});
