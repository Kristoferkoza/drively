import type {
    MockExamAnswerRecord,
    MockExamQuestion,
    MockExamStatus,
} from './mock-exam.types';

export type StoredSession = {
    id: string;
    status: MockExamStatus;
    startedAtMs: number;
    currentIndex: number;
    currentQuestionStartedAtMs: number;
    questions: MockExamQuestion[];
    answers: MockExamAnswerRecord[];
};

const globalForMockExam = globalThis as unknown as {
    __mockExamSessions?: Map<string, StoredSession>;
};

export const sessionStore =
    globalForMockExam.__mockExamSessions ??
    (globalForMockExam.__mockExamSessions = new Map<string, StoredSession>());
