import { routePath } from '@/lib/routes/path';

export const myCoursesApiPaths = {
    list: routePath('/api/v1/schools/my-courses/'),
    drivingHourBalances: routePath('/api/v1/schools/my-driving-hour-balances/'),
    serviceOrders: routePath('/api/v1/schools/my-service-orders/'),
    serviceOrder: routePath('/api/v1/schools/my-service-orders/{orderUuid}/'),
    detail: routePath('/api/v1/schools/my-courses/{courseUuid}/'),
    readiness: routePath('/api/v1/schools/my-courses/{courseUuid}/readiness/'),
    calendarRange: routePath(
        '/api/v1/schools/my-courses/{courseUuid}/calendar/range/',
    ),
    lessonReservations: routePath(
        '/api/v1/schools/my-courses/{courseUuid}/lessons/',
    ),
    lessonCards: routePath(
        '/api/v1/schools/my-courses/{courseUuid}/lesson-cards/',
    ),
    lessonSignature: routePath(
        '/api/v1/schools/my-courses/{courseUuid}/lessons/{lessonUuid}/signature/',
    ),
    lessonProposalResponse: routePath(
        '/api/v1/schools/my-courses/{courseUuid}/lessons/{lessonUuid}/response/',
    ),
    lessonCancel: routePath(
        '/api/v1/schools/my-courses/{courseUuid}/lessons/{lessonUuid}/cancel/',
    ),
    lessonReschedule: routePath(
        '/api/v1/schools/my-courses/{courseUuid}/lessons/{lessonUuid}/reschedule/',
    ),
    instructorProposalResponse: routePath(
        '/api/v1/schools/my-courses/{courseUuid}/instructor-proposals/{proposalUuid}/response/',
    ),
    exams: routePath('/api/v1/schools/my-courses/{courseUuid}/exams/'),
    chat: routePath('/api/v1/schools/my-courses/{courseUuid}/chat/'),
    chatMessages: routePath(
        '/api/v1/schools/my-courses/{courseUuid}/chat/messages/',
    ),
    chatRead: routePath('/api/v1/schools/my-courses/{courseUuid}/chat/read/'),
    chatMessageReport: routePath(
        '/api/v1/schools/my-courses/{courseUuid}/chat/messages/{messageUuid}/report/',
    ),
    documentUpload: routePath(
        '/api/v1/schools/my-courses/{courseUuid}/documents/{documentUuid}/upload/',
    ),
    review: routePath('/api/v1/schools/my-courses/{courseUuid}/review/'),
} as const;
