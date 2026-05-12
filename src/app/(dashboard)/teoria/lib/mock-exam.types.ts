export type MockExamScope = 'basic' | 'specialist';
export type MockExamStatus = 'in-progress' | 'finished' | 'expired';
export type MockExamQuestionPhase = 'read' | 'answer' | 'expired';
export type MockExamAnswerKey = 'TAK' | 'NIE' | 'A' | 'B' | 'C';
export type MockExamMediaType = 'image' | 'video';

export interface MockExamQuestionOption {
    key: MockExamAnswerKey;
    label: string;
}

export interface MockExamMedia {
    type: MockExamMediaType;
    src?: string;
    mimeType?: string;
    captionsSrc?: string;
    captionsLabel?: string;
    title: string;
    description: string;
    alt: string;
}

export interface MockExamQuestion {
    id: string;
    scope: MockExamScope;
    points: 1 | 2 | 3;
    text: string;
    options: MockExamQuestionOption[];
    correctAnswer: MockExamAnswerKey;
    media?: MockExamMedia;
}

export interface MockExamQuestionState extends MockExamQuestion {
    startedAtMs: number;
    readSeconds: number;
    answerSeconds: number;
    deadlineAtMs: number;
}

export interface MockExamAnswerRecord {
    questionId: string;
    selectedAnswer: MockExamAnswerKey | null;
    isCorrect: boolean;
    awardedPoints: number;
    timedOut: boolean;
}

export interface MockExamResult {
    score: number;
    maxScore: number;
    passScore: number;
    passed: boolean;
    correctAnswers: number;
    totalAnswers: number;
}

export interface MockExamSessionPayload {
    sessionId: string;
    status: MockExamStatus;
    currentIndex: number;
    totalQuestions: number;
    startedAtMs: number;
    globalDeadlineAtMs: number;
    currentQuestion: MockExamQuestionState | null;
    answers: MockExamAnswerRecord[];
    reviewQuestions?: MockExamQuestion[];
    result: MockExamResult | null;
}
