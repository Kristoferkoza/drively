import type {
    ExamAnswerRecord,
    ExamQuestion,
    ExamSessionStatus,
} from './exam-session.types';

export type StoredSession = {
    id: string;
    status: ExamSessionStatus;
    startedAtMs: number;
    currentIndex: number;
    currentQuestionStartedAtMs: number;
    questions: ExamQuestion[];
    answers: ExamAnswerRecord[];
};

const globalForExamSession = globalThis as unknown as {
    __examSessions?: Map<string, StoredSession>;
};

export const sessionStore =
    globalForExamSession.__examSessions ??
    (globalForExamSession.__examSessions = new Map<string, StoredSession>());
