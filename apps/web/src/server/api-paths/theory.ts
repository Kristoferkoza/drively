import { routePath } from '@/lib/routes/path';

export const theoryApiPaths = {
    summary: routePath('/api/v1/theory/summary/'),
    licenseCategories: routePath('/api/v1/theory/license-categories/'),
    categories: routePath('/api/v1/theory/categories/'),
    categoryQuestions: routePath(
        '/api/v1/theory/categories/{categoryId}/questions/',
    ),
    categoryQuestionAnswer: routePath(
        '/api/v1/theory/categories/{categoryId}/questions/{sourceQuestionId}/answer/',
    ),
    quickReview: routePath('/api/v1/theory/quick-review/'),
    quickReviewAnswer: routePath(
        '/api/v1/theory/quick-review/{sourceQuestionId}/answer/',
    ),
    mistakes: routePath('/api/v1/theory/mistakes/'),
    mistakeAnswer: routePath(
        '/api/v1/theory/mistakes/{sourceQuestionId}/answer/',
    ),
    examAttempts: routePath('/api/v1/theory/exam-attempts/'),
    examSessions: routePath('/api/v1/theory/exam-sessions/'),
    publicCatalog: routePath('/api/v1/theory/public/catalog/'),
    publicExamSessions: routePath('/api/v1/theory/public/exam-sessions/'),
    publicExamSession: routePath(
        '/api/v1/theory/public/exam-sessions/{sessionId}/',
    ),
    publicExamSessionAnswers: routePath(
        '/api/v1/theory/public/exam-sessions/{sessionId}/answers/',
    ),
    publicExamSessionFinish: routePath(
        '/api/v1/theory/public/exam-sessions/{sessionId}/finish/',
    ),
    publicExamSessionClaim: routePath(
        '/api/v1/theory/public/exam-sessions/claim/',
    ),
    examSession: routePath('/api/v1/theory/exam-sessions/{sessionId}/'),
    examSessionAnswers: routePath(
        '/api/v1/theory/exam-sessions/{sessionId}/answers/',
    ),
    examSessionFinish: routePath(
        '/api/v1/theory/exam-sessions/{sessionId}/finish/',
    ),
} as const;
