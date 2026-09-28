import { ApiError, NetworkError } from '@/lib/api/client';

import { submitQuickReviewAnswer } from '../api';
import { uploadOfflineExam } from './api';
import type { OfflineQuestion } from './catalog';
import {
    enqueue,
    flushOutbox,
    pendingCount,
    readOutbox,
    recordOfflineAnswer,
    type OutboxItem,
} from './outbox';

// The queue is a file; here it is a map, so the policy under test is the retry
// rule rather than the filesystem.
jest.mock('./storage', () => {
    const files = new Map<string, unknown>();
    return {
        __files: files,
        readCategoryJson: (code: string, name: string) =>
            files.get(`${code}/${name}`) ?? null,
        writeCategoryJson: (code: string, name: string, value: unknown) => {
            files.set(`${code}/${name}`, value);
        },
        removeCategoryFile: (code: string, name: string) => {
            files.delete(`${code}/${name}`);
        },
    };
});

jest.mock('./api', () => ({ uploadOfflineExam: jest.fn() }));
jest.mock('../api', () => ({ submitQuickReviewAnswer: jest.fn() }));

const files = (
    jest.requireMock('./storage') as { __files: Map<string, unknown> }
).__files;
const upload = uploadOfflineExam as jest.Mock;
const submit = submitQuickReviewAnswer as jest.Mock;

const CODE = 'B';

function examItem(clientSessionId: string): OutboxItem {
    return {
        kind: 'exam',
        body: {
            clientSessionId,
            licenseCategory: CODE,
            startedAt: '2026-08-26T10:00:00.000Z',
            finishedAt: '2026-08-26T10:20:00.000Z',
            accelerated: false,
            answers: [],
        },
    };
}

function practiceItem(clientAnswerId: string): OutboxItem {
    return {
        kind: 'practice',
        clientAnswerId,
        sourceQuestionId: 'q-1',
        selectedAnswer: 'YES',
        answeredAt: '2026-08-26T10:00:00.000Z',
    };
}

beforeEach(() => {
    files.clear();
    upload.mockReset().mockResolvedValue({});
    submit.mockReset().mockResolvedValue({});
});

describe('flushOutbox', () => {
    it('sends what is queued, oldest first, and leaves nothing behind', async () => {
        enqueue(CODE, examItem('exam-1'));
        enqueue(CODE, practiceItem('answer-1'));

        const result = await flushOutbox(CODE);

        expect(result).toEqual({ sent: 2, discarded: 0, pending: 0 });
        expect(upload).toHaveBeenCalledTimes(1);
        expect(submit).toHaveBeenCalledWith('q-1', 'YES', CODE, {
            clientAnswerId: 'answer-1',
            answeredAt: '2026-08-26T10:00:00.000Z',
        });
        expect(pendingCount(CODE)).toBe(0);
    });

    it('keeps the item the network cut off, and everything behind it', async () => {
        enqueue(CODE, examItem('exam-1'));
        enqueue(CODE, practiceItem('answer-1'));
        upload.mockRejectedValueOnce(new NetworkError());

        const result = await flushOutbox(CODE);

        expect(result).toEqual({ sent: 0, discarded: 0, pending: 2 });
        expect(submit).not.toHaveBeenCalled();
        expect(readOutbox(CODE)).toHaveLength(2);
    });

    it('drops what the server will never accept, so it stops blocking the rest', async () => {
        enqueue(CODE, examItem('exam-1'));
        enqueue(CODE, practiceItem('answer-1'));
        upload.mockRejectedValueOnce(
            new ApiError(422, 'Pytania już nie istnieją'),
        );

        const result = await flushOutbox(CODE);

        expect(result).toEqual({ sent: 1, discarded: 1, pending: 0 });
        expect(submit).toHaveBeenCalledTimes(1);
    });

    it('keeps work whose subscription lapsed, because renewing should still land it', async () => {
        enqueue(CODE, examItem('exam-1'));
        upload.mockRejectedValueOnce(new ApiError(403, 'Wymagana subskrypcja'));

        const result = await flushOutbox(CODE);

        expect(result).toEqual({ sent: 0, discarded: 0, pending: 1 });
    });

    it('does nothing, and says so, when there is nothing to send', async () => {
        expect(await flushOutbox(CODE)).toEqual({
            sent: 0,
            discarded: 0,
            pending: 0,
        });
        expect(upload).not.toHaveBeenCalled();
    });
});

describe('recordOfflineAnswer', () => {
    const question: OfflineQuestion = {
        sourceQuestionId: 'q-7',
        scope: 'basic',
        points: 1,
        category: 'road-rules',
        text: 'Czy wolno?',
        correctAnswer: 'YES',
        explanation: 'Bo tak.',
        options: [
            { key: 'YES', label: 'Tak' },
            { key: 'NO', label: 'Nie' },
        ],
        media: null,
    };

    it('grades on the device and queues the same answer for the server', () => {
        const result = recordOfflineAnswer(
            CODE,
            question,
            'YES',
            new Date('2026-08-26T09:00:00.000Z'),
        );

        expect(result.isCorrect).toBe(true);
        const [queued] = readOutbox(CODE);
        expect(queued).toMatchObject({
            kind: 'practice',
            sourceQuestionId: 'q-7',
            selectedAnswer: 'YES',
            answeredAt: '2026-08-26T09:00:00.000Z',
        });
    });

    it('gives every queued answer its own identifier', () => {
        recordOfflineAnswer(CODE, question, 'YES');
        recordOfflineAnswer(CODE, question, 'NO');

        const ids = readOutbox(CODE).map((item) =>
            item.kind === 'practice' ? item.clientAnswerId : '',
        );
        expect(new Set(ids).size).toBe(2);
    });
});

describe('flushOutbox under a queue that keeps growing', () => {
    it('keeps work queued while it was sending', async () => {
        enqueue(CODE, examItem('exam-1'));
        // The learner rescues an interrupted exam while the first one uploads.
        upload.mockImplementationOnce(async () => {
            enqueue(CODE, examItem('exam-2'));
            return {};
        });

        const result = await flushOutbox(CODE);

        expect(result.sent).toBe(1);
        expect(readOutbox(CODE).map((item) => identityOf(item))).toEqual([
            'exam-2',
        ]);
    });
});

describe('the queue ceiling', () => {
    it('drops a single answer before it drops a whole exam', () => {
        enqueue(CODE, examItem('exam-1'));
        for (let index = 0; index < 210; index += 1) {
            enqueue(CODE, practiceItem(`answer-${index}`));
        }

        const queued = readOutbox(CODE);
        expect(queued).toHaveLength(200);
        expect(queued.filter((item) => item.kind === 'exam')).toHaveLength(1);
    });
});

function identityOf(item: OutboxItem): string {
    return item.kind === 'exam'
        ? item.body.clientSessionId
        : item.clientAnswerId;
}
