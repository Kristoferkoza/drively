import type {
    TheoryQuestionMedia,
    TheoryQuestionMediaType,
} from './media';

export type ExamScope = 'basic' | 'specialist';
export type ExamSessionStatus = 'in-progress' | 'finished' | 'expired';
export type ExamQuestionPhase = 'read' | 'answer' | 'expired';
export type ExamAnswerKey = 'TAK' | 'NIE' | 'A' | 'B' | 'C';
export type ExamMediaType = TheoryQuestionMediaType;

export interface ExamQuestionOption {
    key: ExamAnswerKey;
    label: string;
}

export type ExamMedia = TheoryQuestionMedia;

export interface ExamQuestionPublic {
    id: string;
    scope: ExamScope;
    points: 1 | 2 | 3;
    text: string;
    options: ExamQuestionOption[];
    media?: ExamMedia;
}

export interface ExamQuestion extends ExamQuestionPublic {
    correctAnswer: ExamAnswerKey;
    explanation?: string;
}

export interface ExamQuestionState extends ExamQuestionPublic {
    startedAtMs: number;
    readSeconds: number;
    answerSeconds: number;
    deadlineAtMs: number;
}

export interface ExamAnswerRecord {
    questionId: string;
    selectedAnswer: ExamAnswerKey | null;
    isCorrect: boolean;
    awardedPoints: number;
    timedOut: boolean;
}

export interface ExamResult {
    score: number;
    maxScore: number;
    passScore: number;
    passed: boolean;
    correctAnswers: number;
    totalAnswers: number;
}

export interface ExamSessionPayload {
    sessionId: string;
    licenseCategory?: string;
    status: ExamSessionStatus;
    currentIndex: number;
    totalQuestions: number;
    startedAtMs: number;
    serverNowMs?: number;
    globalDeadlineAtMs: number;
    currentQuestion: ExamQuestionState | null;
    answers: ExamAnswerRecord[];
    reviewQuestions?: ExamQuestion[] | null;
    result: ExamResult | null;
}
