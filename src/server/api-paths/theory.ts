import { path } from '@/server/path';

export const theoryApiPaths = {
    summary: path('/api/v1/theory/summary/'),
    licenseCategories: path('/api/v1/theory/license-categories/'),
    categories: path('/api/v1/theory/categories/'),
    categoryQuestions: path(
        '/api/v1/theory/categories/{categoryId}/questions/',
    ),
    categoryQuestionAnswer: path(
        '/api/v1/theory/categories/{categoryId}/questions/{sourceQuestionId}/answer/',
    ),
    quickReview: path('/api/v1/theory/quick-review/'),
    quickReviewAnswer: path(
        '/api/v1/theory/quick-review/{sourceQuestionId}/answer/',
    ),
    mistakes: path('/api/v1/theory/mistakes/'),
    mistakeAnswer: path('/api/v1/theory/mistakes/{sourceQuestionId}/answer/'),
    examAttempts: path('/api/v1/theory/exam-attempts/'),
    examSessions: path('/api/v1/theory/exam-sessions/'),
    publicExamSessions: path('/api/v1/theory/public/exam-sessions/'),
    publicExamSession: path('/api/v1/theory/public/exam-sessions/{sessionId}/'),
    publicExamSessionAnswers: path(
        '/api/v1/theory/public/exam-sessions/{sessionId}/answers/',
    ),
    publicExamSessionFinish: path(
        '/api/v1/theory/public/exam-sessions/{sessionId}/finish/',
    ),
    publicExamSessionClaim: path(
        '/api/v1/theory/public/exam-sessions/claim/',
    ),
    examSession: path('/api/v1/theory/exam-sessions/{sessionId}/'),
    examSessionAnswers: path(
        '/api/v1/theory/exam-sessions/{sessionId}/answers/',
    ),
    examSessionFinish: path(
        '/api/v1/theory/exam-sessions/{sessionId}/finish/',
    ),
} as const;
