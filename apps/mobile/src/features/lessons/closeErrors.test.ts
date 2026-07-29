import { ApiError } from '@/lib/api/client';

import { closeErrorMessage } from './closeErrors';

describe('closeErrorMessage', () => {
    it('reads the bare list DRF sends from the lesson services', () => {
        // complete_school_driving_lesson raises ValidationError("..."), which
        // serialises to ["..."], not {"detail": "..."}. This is the message that
        // tells the instructor the office already closed the lesson.
        const error = new ApiError(400, 'Błąd żądania.', [
            'Można zakończyć tylko zaplanowaną lekcję.',
        ]);

        expect(closeErrorMessage(error)).toBe(
            'Można zakończyć tylko zaplanowaną lekcję.',
        );
    });

    it('reads a detail object too', () => {
        const error = new ApiError(400, 'Błąd żądania.', {
            detail: 'Nieobecności nie można oznaczyć jako zakończonej.',
        });

        expect(closeErrorMessage(error)).toBe(
            'Nieobecności nie można oznaczyć jako zakończonej.',
        );
    });

    it('sends the instructor somewhere useful on a refusal', () => {
        // A 403 here means the lesson is somebody else's; repeating the attempt
        // will not help, so the message points at the panel instead.
        expect(closeErrorMessage(new ApiError(403, 'Brak uprawnień.'))).toMatch(
            /panelu/,
        );
    });

    it('has something to say about an error it has never seen', () => {
        expect(closeErrorMessage(new Error('boom'))).toMatch(/Spróbuj/);
    });
});
