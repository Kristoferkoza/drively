import { path } from '@/server/path';

export const schoolsApiPaths = {
    memberships: path('/api/v1/schools/memberships/'),
    membership: path('/api/v1/schools/memberships/{schoolUuid}/'),
    membershipDashboard: path(
        '/api/v1/schools/memberships/{schoolUuid}/dashboard/',
    ),
    membershipOperationsInbox: path(
        '/api/v1/schools/memberships/{schoolUuid}/operations/inbox/',
    ),
    membershipCalendarRange: path(
        '/api/v1/schools/memberships/{schoolUuid}/calendar/range/',
    ),
    membershipCalendarBookableSlots: path(
        '/api/v1/schools/memberships/{schoolUuid}/calendar/bookable-slots/',
    ),
    membershipCalendarBookableSlotsGeneratePreview: path(
        '/api/v1/schools/memberships/{schoolUuid}/calendar/bookable-slots/generate-preview/',
    ),
    membershipCalendarBookableSlotsGenerateCommit: path(
        '/api/v1/schools/memberships/{schoolUuid}/calendar/bookable-slots/generate-commit/',
    ),
    membershipCalendarBookableSlot: path(
        '/api/v1/schools/memberships/{schoolUuid}/calendar/bookable-slots/{slotUuid}/',
    ),
    membershipCalendarInstructorPreferences: path(
        '/api/v1/schools/memberships/{schoolUuid}/calendar/instructor-preferences/',
    ),
    membershipLessons: path(
        '/api/v1/schools/memberships/{schoolUuid}/lessons/',
    ),
    membershipLessonOptions: path(
        '/api/v1/schools/memberships/{schoolUuid}/lessons/options/',
    ),
    membershipLessonAvailableSlots: path(
        '/api/v1/schools/memberships/{schoolUuid}/lessons/available-slots/',
    ),
    membershipLesson: path(
        '/api/v1/schools/memberships/{schoolUuid}/lessons/{lessonUuid}/',
    ),
    membershipLessonCancel: path(
        '/api/v1/schools/memberships/{schoolUuid}/lessons/{lessonUuid}/cancel/',
    ),
    membershipLessonComplete: path(
        '/api/v1/schools/memberships/{schoolUuid}/lessons/{lessonUuid}/complete/',
    ),
    membershipLessonDocumentation: path(
        '/api/v1/schools/memberships/{schoolUuid}/lessons/{lessonUuid}/documentation/',
    ),
    membershipLessonDocumentationSignInstructor: path(
        '/api/v1/schools/memberships/{schoolUuid}/lessons/{lessonUuid}/documentation/sign/instructor/',
    ),
    membershipLessonDocumentationSignStudent: path(
        '/api/v1/schools/memberships/{schoolUuid}/lessons/{lessonUuid}/documentation/sign/student/',
    ),
    membershipLessonDocumentationLock: path(
        '/api/v1/schools/memberships/{schoolUuid}/lessons/{lessonUuid}/documentation/lock/',
    ),
    membershipLessonDocumentationAuditLog: path(
        '/api/v1/schools/memberships/{schoolUuid}/lessons/{lessonUuid}/documentation/audit-log/',
    ),
    membershipLessonDocumentationOutstanding: path(
        '/api/v1/schools/memberships/{schoolUuid}/lessons/documentation/outstanding/',
    ),
    membershipLessonDocumentationExport: path(
        '/api/v1/schools/memberships/{schoolUuid}/lessons/{lessonUuid}/documentation/export/',
    ),
    membershipLessonDocumentationAmendments: path(
        '/api/v1/schools/memberships/{schoolUuid}/lessons/{lessonUuid}/documentation/amendments/',
    ),
    membershipLessonDocumentationAmendmentApprove: path(
        '/api/v1/schools/memberships/{schoolUuid}/lessons/{lessonUuid}/documentation/amendments/{amendmentUuid}/approve/',
    ),
    membershipLessonDocumentationAmendmentReject: path(
        '/api/v1/schools/memberships/{schoolUuid}/lessons/{lessonUuid}/documentation/amendments/{amendmentUuid}/reject/',
    ),
    membershipLessonNoShow: path(
        '/api/v1/schools/memberships/{schoolUuid}/lessons/{lessonUuid}/no-show/',
    ),
    membershipAvailability: path(
        '/api/v1/schools/memberships/{schoolUuid}/availability/',
    ),
    membershipOwnAvailability: path(
        '/api/v1/schools/memberships/{schoolUuid}/availability/me/',
    ),
    membershipOwnAvailabilityPreview: path(
        '/api/v1/schools/memberships/{schoolUuid}/availability/me/preview/',
    ),
    membershipOwnAvailabilityDateExceptions: path(
        '/api/v1/schools/memberships/{schoolUuid}/availability/me/date-exceptions/',
    ),
    membershipOwnAvailabilityDateException: path(
        '/api/v1/schools/memberships/{schoolUuid}/availability/me/date-exceptions/{exceptionUuid}/',
    ),
    membershipCourseOffers: path(
        '/api/v1/schools/memberships/{schoolUuid}/course-offers/',
    ),
    membershipCourseOffer: path(
        '/api/v1/schools/memberships/{schoolUuid}/course-offers/{offerUuid}/',
    ),
    membershipCourseOfferDeactivate: path(
        '/api/v1/schools/memberships/{schoolUuid}/course-offers/{offerUuid}/deactivate/',
    ),
    membershipServices: path(
        '/api/v1/schools/memberships/{schoolUuid}/services/',
    ),
    membershipService: path(
        '/api/v1/schools/memberships/{schoolUuid}/services/{serviceUuid}/',
    ),
    membershipServiceDeactivate: path(
        '/api/v1/schools/memberships/{schoolUuid}/services/{serviceUuid}/deactivate/',
    ),
    membershipServiceOrders: path(
        '/api/v1/schools/memberships/{schoolUuid}/service-orders/',
    ),
    membershipServiceOrder: path(
        '/api/v1/schools/memberships/{schoolUuid}/service-orders/{orderUuid}/',
    ),
    membershipDocuments: path(
        '/api/v1/schools/memberships/{schoolUuid}/documents/',
    ),
    membershipDocument: path(
        '/api/v1/schools/memberships/{schoolUuid}/documents/{documentUuid}/',
    ),
    membershipDocumentUpload: path(
        '/api/v1/schools/memberships/{schoolUuid}/documents/{documentUuid}/upload/',
    ),
    membershipExams: path('/api/v1/schools/memberships/{schoolUuid}/exams/'),
    membershipExam: path(
        '/api/v1/schools/memberships/{schoolUuid}/exams/{examUuid}/',
    ),
    membershipFinances: path(
        '/api/v1/schools/memberships/{schoolUuid}/finances/',
    ),
    membershipFinancesExport: path(
        '/api/v1/schools/memberships/{schoolUuid}/finances/export/',
    ),
    membershipFinanceSettlement: path(
        '/api/v1/schools/memberships/{schoolUuid}/finances/settlement/',
    ),
    membershipStudents: path(
        '/api/v1/schools/memberships/{schoolUuid}/students/',
    ),
    membershipStudentsWaitingInstructor: path(
        '/api/v1/schools/memberships/{schoolUuid}/students/waiting-instructor/',
    ),
    membershipStudentsPreferredInstructorQueue: path(
        '/api/v1/schools/memberships/{schoolUuid}/students/preferred-instructors/{instructorUuid}/queue/',
    ),
    membershipStudent: path(
        '/api/v1/schools/memberships/{schoolUuid}/students/{courseUuid}/',
    ),
    membershipStudentInstructor: path(
        '/api/v1/schools/memberships/{schoolUuid}/students/{courseUuid}/instructor/',
    ),
    membershipStudentInstructorProposals: path(
        '/api/v1/schools/memberships/{schoolUuid}/students/{courseUuid}/instructor-proposals/',
    ),
    membershipStudentInstructorProposalCancel: path(
        '/api/v1/schools/memberships/{schoolUuid}/students/{courseUuid}/instructor-proposals/{proposalUuid}/cancel/',
    ),
    membershipStudentReadiness: path(
        '/api/v1/schools/memberships/{schoolUuid}/students/{courseUuid}/readiness/',
    ),
    membershipStudentDocumentationCard: path(
        '/api/v1/schools/memberships/{schoolUuid}/students/{enrollmentUuid}/documentation-card/',
    ),
    membershipAnnouncements: path(
        '/api/v1/schools/memberships/{schoolUuid}/announcements/',
    ),
    membershipAnnouncement: path(
        '/api/v1/schools/memberships/{schoolUuid}/announcements/{announcementUuid}/',
    ),
    membershipReviews: path(
        '/api/v1/schools/memberships/{schoolUuid}/reviews/',
    ),
    chatThreads: path('/api/v1/schools/memberships/{schoolUuid}/chat/threads/'),
    studentChat: path(
        '/api/v1/schools/memberships/{schoolUuid}/students/{enrollmentUuid}/chat/',
    ),
    studentChatMessages: path(
        '/api/v1/schools/memberships/{schoolUuid}/students/{enrollmentUuid}/chat/messages/',
    ),
    studentChatRead: path(
        '/api/v1/schools/memberships/{schoolUuid}/students/{enrollmentUuid}/chat/read/',
    ),
    membershipVehicles: path(
        '/api/v1/schools/memberships/{schoolUuid}/vehicles/',
    ),
    membershipVehicle: path(
        '/api/v1/schools/memberships/{schoolUuid}/vehicles/{vehicleUuid}/',
    ),
    membershipVehicleDeactivate: path(
        '/api/v1/schools/memberships/{schoolUuid}/vehicles/{vehicleUuid}/deactivate/',
    ),
    membershipStaff: path('/api/v1/schools/memberships/{schoolUuid}/staff/'),
    membershipStaffMember: path(
        '/api/v1/schools/memberships/{schoolUuid}/staff/{staffUuid}/',
    ),
    membershipStaffWorkload: path(
        '/api/v1/schools/memberships/{schoolUuid}/staff/workload/',
    ),
    membershipJoinRequests: path(
        '/api/v1/schools/memberships/{schoolUuid}/join-requests/',
    ),
    membershipJoinRequestAction: path(
        '/api/v1/schools/memberships/{schoolUuid}/join-requests/{requestUuid}/{action}/',
    ),
    membershipBranches: path(
        '/api/v1/schools/memberships/{schoolUuid}/branches/',
    ),
    membershipBranchDetail: path(
        '/api/v1/schools/memberships/{schoolUuid}/branches/{branchUuid}/',
    ),
    membershipStaffPermissions: path(
        '/api/v1/schools/memberships/{schoolUuid}/staff/{staffUuid}/permissions/',
    ),
    membershipSettings: path(
        '/api/v1/schools/memberships/{schoolUuid}/settings/',
    ),
    membershipSettingsJoinCodeRotate: path(
        '/api/v1/schools/memberships/{schoolUuid}/settings/join-code/rotate/',
    ),
    membershipSettingsCoverImage: path(
        '/api/v1/schools/memberships/{schoolUuid}/settings/cover-image/',
    ),
    membershipSettingsLogo: path(
        '/api/v1/schools/memberships/{schoolUuid}/settings/logo/',
    ),
    membershipPracticalExamAttempts: path(
        '/api/v1/schools/memberships/{schoolUuid}/practical-exam-attempts/',
    ),
    connections: path('/api/v1/schools/connections/'),
    joinRequests: path('/api/v1/schools/join-requests/'),
    search: path('/api/v1/schools/search/'),
    publicSchool: path('/api/v1/schools/public/{schoolUuid}/'),
    publicSchoolReviews: path('/api/v1/schools/public/{schoolUuid}/reviews/'),
    publicSchoolBySlug: path('/api/v1/schools/public/by-slug/{schoolSlug}/'),
    publicCities: path('/api/v1/schools/public/cities/'),
    publicSchoolLeads: path('/api/v1/schools/public/school-leads/'),
    publicSitemap: path('/api/v1/schools/public/sitemap/'),
    courseOffer: path('/api/v1/schools/course-offers/{courseUuid}/'),
    courseOfferEnrollment: path(
        '/api/v1/schools/course-offers/{courseUuid}/enroll/',
    ),
} as const;
