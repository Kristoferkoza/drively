import { apiPath } from '@/lib/routes/path';

export const myCoursesApiPaths = {
    list: apiPath('/api/v1/schools/my-courses/'),
    drivingHourBalances: apiPath('/api/v1/schools/my-driving-hour-balances/'),
    serviceOrders: apiPath('/api/v1/schools/my-service-orders/'),
    serviceOrder: apiPath('/api/v1/schools/my-service-orders/{orderUuid}/'),
    detail: apiPath('/api/v1/schools/my-courses/{courseUuid}/'),
    readiness: apiPath('/api/v1/schools/my-courses/{courseUuid}/readiness/'),
    calendarRange: apiPath(
        '/api/v1/schools/my-courses/{courseUuid}/calendar/range/',
    ),
    calendarBookableDays: apiPath(
        '/api/v1/schools/my-courses/{courseUuid}/calendar/bookable-days/',
    ),
    lessonReservations: apiPath(
        '/api/v1/schools/my-courses/{courseUuid}/lessons/',
    ),
    lessonCards: apiPath(
        '/api/v1/schools/my-courses/{courseUuid}/lesson-cards/',
    ),
    lessonSignature: apiPath(
        '/api/v1/schools/my-courses/{courseUuid}/lessons/{lessonUuid}/signature/',
    ),
    lessonProposalResponse: apiPath(
        '/api/v1/schools/my-courses/{courseUuid}/lessons/{lessonUuid}/response/',
    ),
    lessonCancel: apiPath(
        '/api/v1/schools/my-courses/{courseUuid}/lessons/{lessonUuid}/cancel/',
    ),
    lessonReschedule: apiPath(
        '/api/v1/schools/my-courses/{courseUuid}/lessons/{lessonUuid}/reschedule/',
    ),
    instructorProposalResponse: apiPath(
        '/api/v1/schools/my-courses/{courseUuid}/instructor-proposals/{proposalUuid}/response/',
    ),
    exams: apiPath('/api/v1/schools/my-courses/{courseUuid}/exams/'),
    exam: apiPath('/api/v1/schools/my-courses/{courseUuid}/exams/{examUuid}/'),
    chat: apiPath('/api/v1/schools/my-courses/{courseUuid}/chat/'),
    chatMessages: apiPath(
        '/api/v1/schools/my-courses/{courseUuid}/chat/messages/',
    ),
    chatRead: apiPath('/api/v1/schools/my-courses/{courseUuid}/chat/read/'),
    chatMessageReport: apiPath(
        '/api/v1/schools/my-courses/{courseUuid}/chat/messages/{messageUuid}/report/',
    ),
    review: apiPath('/api/v1/schools/my-courses/{courseUuid}/review/'),
} as const;
