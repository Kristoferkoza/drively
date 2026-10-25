import { ApiError } from '@/lib/api/client';

import { fetchExamSession, type ExamSession } from './examApi';
import { onlineExamEngine } from './examEngine';
import {
    clearStoredExamSession,
    getStoredExamSessionId,
    storeExamSessionId,
} from './examStorage';

jest.mock('./examApi', () => ({ fetchExamSession: jest.fn() }));
jest.mock('./examStorage', () => ({
    getStoredExamSessionId: jest.fn(),
    storeExamSessionId: jest.fn(),
    clearStoredExamSession: jest.fn(),
}));

const fetchSession = jest.mocked(fetchExamSession);
const storedId = jest.mocked(getStoredExamSessionId);

const session = (status: ExamSession['status']) =>
    ({ sessionId: 'from-link', status }) as ExamSession;

describe('onlineExamEngine.restore', () => {
    it('resumes the attempt a link names on a phone that never stored it', async () => {
        storedId.mockReturnValue(null);
        fetchSession.mockResolvedValue(session('in-progress'));

        const restored = await onlineExamEngine('B', 'from-link').restore();

        expect(fetchSession).toHaveBeenCalledWith('from-link');
        expect(restored?.sessionId).toBe('from-link');
        // Coming back without the link has to find the same attempt.
        expect(storeExamSessionId).toHaveBeenCalledWith('B', 'from-link');
    });

    it('prefers the linked attempt over the one this phone remembers', async () => {
        storedId.mockReturnValue('remembered');
        fetchSession.mockResolvedValue(session('in-progress'));

        await onlineExamEngine('B', 'from-link').restore();

        expect(fetchSession).toHaveBeenCalledWith('from-link');
    });

    it('keeps the remembered pointer when a linked attempt is gone', async () => {
        storedId.mockReturnValue('remembered');
        fetchSession.mockRejectedValue(new ApiError(404, 'Nie znaleziono.'));

        await expect(
            onlineExamEngine('B', 'from-link').restore(),
        ).resolves.toBeNull();
        expect(clearStoredExamSession).not.toHaveBeenCalled();
    });

    it('drops its own pointer once the server no longer has the attempt', async () => {
        storedId.mockReturnValue('remembered');
        fetchSession.mockRejectedValue(new ApiError(404, 'Nie znaleziono.'));

        await expect(onlineExamEngine('B').restore()).resolves.toBeNull();
        expect(clearStoredExamSession).toHaveBeenCalledWith('B');
    });

    it('does not store an attempt that already ended', async () => {
        storedId.mockReturnValue(null);
        fetchSession.mockResolvedValue(session('finished'));

        await onlineExamEngine('B', 'from-link').restore();

        expect(storeExamSessionId).not.toHaveBeenCalled();
    });
});
