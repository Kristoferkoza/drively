export type ExamScope = 'basic' | 'specialist';
export type ExamSessionStatus = 'in-progress' | 'finished' | 'expired';
export type ExamQuestionPhase = 'read' | 'answer' | 'expired';
export type ExamAnswerKey = 'TAK' | 'NIE' | 'A' | 'B' | 'C';
export type ExamMediaType = 'image' | 'video';

export interface ExamQuestionOption {
    key: ExamAnswerKey;
    label: string;
}

export interface ExamMedia {
    type: ExamMediaType;
    src?: string;
    mimeType?: string;
    captionsSrc?: string;
    captionsLabel?: string;
    title: string;
    description: string;
    alt: string;
}

export interface ExamQuestion {
    id: string;
    scope: ExamScope;
    points: 1 | 2 | 3;
    text: string;
    options: ExamQuestionOption[];
    correctAnswer: ExamAnswerKey;
    media?: ExamMedia;
}

export interface ExamQuestionState extends ExamQuestion {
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
    status: ExamSessionStatus;
    currentIndex: number;
    totalQuestions: number;
    startedAtMs: number;
    globalDeadlineAtMs: number;
    currentQuestion: ExamQuestionState | null;
    answers: ExamAnswerRecord[];
    reviewQuestions?: ExamQuestion[];
    result: ExamResult | null;
}
