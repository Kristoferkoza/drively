import { path } from '@/server/path';

export const myCoursesApiPaths = {
    list: path('/api/v1/schools/my-courses/'),
    drivingHourBalances: path('/api/v1/schools/my-driving-hour-balances/'),
    serviceOrders: path('/api/v1/schools/my-service-orders/'),
    serviceOrder: path('/api/v1/schools/my-service-orders/{orderUuid}/'),
    detail: path('/api/v1/schools/my-courses/{courseUuid}/'),
    readiness: path('/api/v1/schools/my-courses/{courseUuid}/readiness/'),
    calendarRange: path(
        '/api/v1/schools/my-courses/{courseUuid}/calendar/range/',
    ),
    availableLessonSlots: path(
        '/api/v1/schools/my-courses/{courseUuid}/lessons/available-slots/',
    ),
    lessonReservations: path(
        '/api/v1/schools/my-courses/{courseUuid}/lessons/',
    ),
    lessonProposalResponse: path(
        '/api/v1/schools/my-courses/{courseUuid}/lessons/{lessonUuid}/response/',
    ),
    lessonCancel: path(
        '/api/v1/schools/my-courses/{courseUuid}/lessons/{lessonUuid}/cancel/',
    ),
    lessonReschedule: path(
        '/api/v1/schools/my-courses/{courseUuid}/lessons/{lessonUuid}/reschedule/',
    ),
    instructorProposalResponse: path(
        '/api/v1/schools/my-courses/{courseUuid}/instructor-proposals/{proposalUuid}/response/',
    ),
    exams: path('/api/v1/schools/my-courses/{courseUuid}/exams/'),
    chat: path('/api/v1/schools/my-courses/{courseUuid}/chat/'),
    chatMessages: path(
        '/api/v1/schools/my-courses/{courseUuid}/chat/messages/',
    ),
    chatRead: path('/api/v1/schools/my-courses/{courseUuid}/chat/read/'),
    documentUpload: path(
        '/api/v1/schools/my-courses/{courseUuid}/documents/{documentUuid}/upload/',
    ),
    review: path('/api/v1/schools/my-courses/{courseUuid}/review/'),
} as const;
