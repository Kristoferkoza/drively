import { apiPath } from '@/lib/routes/path';

export const theoryApiPaths = {
    summary: apiPath('/api/v1/theory/summary/'),
    licenseCategories: apiPath('/api/v1/theory/license-categories/'),
    categories: apiPath('/api/v1/theory/categories/'),
    categoryQuestions: apiPath(
        '/api/v1/theory/categories/{categoryId}/questions/',
    ),
    categoryQuestionAnswer: apiPath(
        '/api/v1/theory/categories/{categoryId}/questions/{sourceQuestionId}/answer/',
    ),
    quickReview: apiPath('/api/v1/theory/quick-review/'),
    quickReviewAnswer: apiPath(
        '/api/v1/theory/quick-review/{sourceQuestionId}/answer/',
    ),
    mistakes: apiPath('/api/v1/theory/mistakes/'),
    mistakeAnswer: apiPath(
        '/api/v1/theory/mistakes/{sourceQuestionId}/answer/',
    ),
    examAttempts: apiPath('/api/v1/theory/exam-attempts/'),
    examSessions: apiPath('/api/v1/theory/exam-sessions/'),
    publicCatalog: apiPath('/api/v1/theory/public/catalog/'),
    publicExamSessions: apiPath('/api/v1/theory/public/exam-sessions/'),
    publicExamSession: apiPath(
        '/api/v1/theory/public/exam-sessions/{sessionId}/',
    ),
    publicExamSessionAnswers: apiPath(
        '/api/v1/theory/public/exam-sessions/{sessionId}/answers/',
    ),
    publicExamSessionFinish: apiPath(
        '/api/v1/theory/public/exam-sessions/{sessionId}/finish/',
    ),
    publicExamSessionClaim: apiPath(
        '/api/v1/theory/public/exam-sessions/claim/',
    ),
    examSession: apiPath('/api/v1/theory/exam-sessions/{sessionId}/'),
    examSessionAnswers: apiPath(
        '/api/v1/theory/exam-sessions/{sessionId}/answers/',
    ),
    examSessionFinish: apiPath(
        '/api/v1/theory/exam-sessions/{sessionId}/finish/',
    ),
} as const;
