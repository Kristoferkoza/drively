import type { OfflineCatalog, OfflineQuestion } from './catalog';
import { drawOfflineExam, type OfflineExamSession } from './exam';
import { offlineExamEngine, salvageOfflineExam } from './examEngine';
import { readOutbox } from './outbox';

jest.mock('expo-file-system', () => ({
    Directory: class {},
    File: class {},
    Paths: { document: '/documents' },
}));

// Files as a map: what is under test is which answers survive, not the disk.
jest.mock('./storage', () => {
    const files = new Map<string, unknown>();
    return {
        __files: files,
        EXAM_FILE: 'exam.json',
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

const files = jest.requireMock<{ __files: Map<string, unknown> }>(
    './storage',
).__files;

const CODE = 'B';
const START = new Date('2026-08-26T10:00:00.000Z');

function question(id: string, points: number): OfflineQuestion {
    return {
        sourceQuestionId: id,
        scope: 'basic',
        points,
        category: 'road-rules',
        text: `Pytanie ${id}`,
        correctAnswer: 'YES',
        explanation: '',
        options: [
            { key: 'YES', label: 'Tak' },
            { key: 'NO', label: 'Nie' },
        ],
        media: null,
    };
}

const CATALOG: OfflineCatalog = {
    licenseCategory: CODE,
    releaseVersion: '2026-07',
    downloadedAt: START.toISOString(),
    questions: [question('a', 3), question('b', 3), question('c', 1)],
    exam: {
        blueprint: [
            { scope: 'basic', points: 3, count: 2 },
            { scope: 'basic', points: 1, count: 1 },
        ],
        totalSeconds: 300,
        basicReadSeconds: 20,
        basicAnswerSeconds: 15,
        specialistTotalSeconds: 50,
        passScore: 5,
    },
};

beforeEach(() => files.clear());

describe('offlineExamEngine', () => {
    it('hands a finished exam to the outbox and stops reopening it', async () => {
        const engine = offlineExamEngine(CATALOG, () => START);
        const started = await engine.start(false);
        const finished = await engine.finish(started);

        engine.release(finished);

        expect(readOutbox(CODE)).toHaveLength(1);
        expect(await engine.restore()).toBeNull();
    });

    it('files nothing for an exam still being taken', async () => {
        const engine = offlineExamEngine(CATALOG, () => START);
        const started = await engine.start(false);

        // Leaving the screen mid-exam must not put half an attempt in history.
        engine.release(started);

        expect(readOutbox(CODE)).toHaveLength(0);
    });

    it('brings back an exam left running, with the answers already given', async () => {
        let now = START;
        const engine = offlineExamEngine(CATALOG, () => now);
        const started = await engine.start(false);
        now = new Date(START.getTime() + 10_000);
        await engine.submit(started, 'YES');

        now = new Date(START.getTime() + 20_000);
        const restored = await engine.restore();

        expect(restored?.status).toBe('in-progress');
        expect(restored?.answers).toHaveLength(1);
        expect(restored?.currentIndex).toBe(1);
    });
});

describe('salvageOfflineExam', () => {
    it('sends an interrupted exam to the queue instead of losing its answers', async () => {
        let now = START;
        const engine = offlineExamEngine(CATALOG, () => now);
        const started = await engine.start(false);
        now = new Date(START.getTime() + 10_000);
        await engine.submit(started, 'YES');

        // The paid period ends here: no screen can reach this exam any more.
        const rescued = salvageOfflineExam(
            CODE,
            new Date(START.getTime() + 30_000),
        );

        expect(rescued).toBe(true);
        const [queued] = readOutbox(CODE);
        expect(queued?.kind).toBe('exam');
        if (queued?.kind === 'exam') {
            // Every question is accounted for, and the one answered is the
            // answer the learner actually gave.
            expect(queued?.body.answers).toHaveLength(3);
            expect(queued?.body.answers[0]).toMatchObject({
                selectedAnswer: 'YES',
            });
        }
        expect(files.get(`${CODE}/exam.json`)).toBeUndefined();
    });

    it('has nothing to do when no exam was interrupted', () => {
        expect(salvageOfflineExam(CODE)).toBe(false);
        expect(readOutbox(CODE)).toHaveLength(0);
    });

    it('keeps the identifier the draw generated, so a resend records one attempt', async () => {
        const engine = offlineExamEngine(CATALOG, () => START);
        const started = await engine.start(false);
        const stored = files.get(`${CODE}/exam.json`) as OfflineExamSession;

        salvageOfflineExam(CODE, new Date(START.getTime() + 30_000));

        const [queued] = readOutbox(CODE);
        if (queued?.kind === 'exam') {
            expect(queued?.body.clientSessionId).toBe(stored.sessionId);
            expect(queued?.body.clientSessionId).toBe(started.sessionId);
        }
    });
});

describe('drawOfflineExam', () => {
    it('gives each draw its own identifier', () => {
        const first = drawOfflineExam(CATALOG, { now: START });
        const second = drawOfflineExam(CATALOG, { now: START });

        expect(first.sessionId).not.toBe(second.sessionId);
    });
});
