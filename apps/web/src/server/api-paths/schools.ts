import { path } from '@/server/path';

export const schoolsApiPaths = {
    memberships: path('/api/v1/schools/memberships/'),
    membership: path('/api/v1/schools/memberships/{schoolSlug}/'),
    membershipDashboard: path(
        '/api/v1/schools/memberships/{schoolSlug}/dashboard/',
    ),
    membershipOperationsInbox: path(
        '/api/v1/schools/memberships/{schoolSlug}/operations/inbox/',
    ),
    membershipCalendarRange: path(
        '/api/v1/schools/memberships/{schoolSlug}/calendar/range/',
    ),
    membershipCalendarBookableSlots: path(
        '/api/v1/schools/memberships/{schoolSlug}/calendar/bookable-slots/',
    ),
    membershipCalendarBookableSlotsGeneratePreview: path(
        '/api/v1/schools/memberships/{schoolSlug}/calendar/bookable-slots/generate-preview/',
    ),
    membershipCalendarBookableSlotsGenerateCommit: path(
        '/api/v1/schools/memberships/{schoolSlug}/calendar/bookable-slots/generate-commit/',
    ),
    membershipCalendarBookableSlot: path(
        '/api/v1/schools/memberships/{schoolSlug}/calendar/bookable-slots/{slotUuid}/',
    ),
    membershipCalendarInstructorPreferences: path(
        '/api/v1/schools/memberships/{schoolSlug}/calendar/instructor-preferences/',
    ),
    membershipLessons: path(
        '/api/v1/schools/memberships/{schoolSlug}/lessons/',
    ),
    membershipLessonOptions: path(
        '/api/v1/schools/memberships/{schoolSlug}/lessons/options/',
    ),
    membershipLessonAvailableSlots: path(
        '/api/v1/schools/memberships/{schoolSlug}/lessons/available-slots/',
    ),
    membershipLesson: path(
        '/api/v1/schools/memberships/{schoolSlug}/lessons/{lessonUuid}/',
    ),
    membershipLessonCancel: path(
        '/api/v1/schools/memberships/{schoolSlug}/lessons/{lessonUuid}/cancel/',
    ),
    membershipLessonComplete: path(
        '/api/v1/schools/memberships/{schoolSlug}/lessons/{lessonUuid}/complete/',
    ),
    membershipLessonDocumentation: path(
        '/api/v1/schools/memberships/{schoolSlug}/lessons/{lessonUuid}/documentation/',
    ),
    membershipLessonDocumentationSignInstructor: path(
        '/api/v1/schools/memberships/{schoolSlug}/lessons/{lessonUuid}/documentation/sign/instructor/',
    ),
    membershipLessonDocumentationSignStudent: path(
        '/api/v1/schools/memberships/{schoolSlug}/lessons/{lessonUuid}/documentation/sign/student/',
    ),
    membershipLessonDocumentationLock: path(
        '/api/v1/schools/memberships/{schoolSlug}/lessons/{lessonUuid}/documentation/lock/',
    ),
    membershipLessonDocumentationAuditLog: path(
        '/api/v1/schools/memberships/{schoolSlug}/lessons/{lessonUuid}/documentation/audit-log/',
    ),
    membershipLessonDocumentationOutstanding: path(
        '/api/v1/schools/memberships/{schoolSlug}/lessons/documentation/outstanding/',
    ),
    membershipLessonDocumentationExport: path(
        '/api/v1/schools/memberships/{schoolSlug}/lessons/{lessonUuid}/documentation/export/',
    ),
    membershipLessonDocumentationAmendments: path(
        '/api/v1/schools/memberships/{schoolSlug}/lessons/{lessonUuid}/documentation/amendments/',
    ),
    membershipLessonDocumentationAmendmentApprove: path(
        '/api/v1/schools/memberships/{schoolSlug}/lessons/{lessonUuid}/documentation/amendments/{amendmentUuid}/approve/',
    ),
    membershipLessonDocumentationAmendmentReject: path(
        '/api/v1/schools/memberships/{schoolSlug}/lessons/{lessonUuid}/documentation/amendments/{amendmentUuid}/reject/',
    ),
    membershipLessonNoShow: path(
        '/api/v1/schools/memberships/{schoolSlug}/lessons/{lessonUuid}/no-show/',
    ),
    membershipAvailability: path(
        '/api/v1/schools/memberships/{schoolSlug}/availability/',
    ),
    membershipOwnAvailability: path(
        '/api/v1/schools/memberships/{schoolSlug}/availability/me/',
    ),
    membershipOwnAvailabilityPreview: path(
        '/api/v1/schools/memberships/{schoolSlug}/availability/me/preview/',
    ),
    membershipOwnAvailabilityDateExceptions: path(
        '/api/v1/schools/memberships/{schoolSlug}/availability/me/date-exceptions/',
    ),
    membershipOwnAvailabilityDateException: path(
        '/api/v1/schools/memberships/{schoolSlug}/availability/me/date-exceptions/{exceptionUuid}/',
    ),
    membershipCourseOffers: path(
        '/api/v1/schools/memberships/{schoolSlug}/course-offers/',
    ),
    membershipCourseOffer: path(
        '/api/v1/schools/memberships/{schoolSlug}/course-offers/{offerUuid}/',
    ),
    membershipCourseOfferDeactivate: path(
        '/api/v1/schools/memberships/{schoolSlug}/course-offers/{offerUuid}/deactivate/',
    ),
    membershipServices: path(
        '/api/v1/schools/memberships/{schoolSlug}/services/',
    ),
    membershipService: path(
        '/api/v1/schools/memberships/{schoolSlug}/services/{serviceUuid}/',
    ),
    membershipServiceDeactivate: path(
        '/api/v1/schools/memberships/{schoolSlug}/services/{serviceUuid}/deactivate/',
    ),
    membershipServiceOrders: path(
        '/api/v1/schools/memberships/{schoolSlug}/service-orders/',
    ),
    membershipServiceOrder: path(
        '/api/v1/schools/memberships/{schoolSlug}/service-orders/{orderUuid}/',
    ),
    membershipDocuments: path(
        '/api/v1/schools/memberships/{schoolSlug}/documents/',
    ),
    membershipDocument: path(
        '/api/v1/schools/memberships/{schoolSlug}/documents/{documentUuid}/',
    ),
    membershipDocumentUpload: path(
        '/api/v1/schools/memberships/{schoolSlug}/documents/{documentUuid}/upload/',
    ),
    membershipExams: path('/api/v1/schools/memberships/{schoolSlug}/exams/'),
    membershipExam: path(
        '/api/v1/schools/memberships/{schoolSlug}/exams/{examUuid}/',
    ),
    membershipFinances: path(
        '/api/v1/schools/memberships/{schoolSlug}/finances/',
    ),
    membershipFinancesExport: path(
        '/api/v1/schools/memberships/{schoolSlug}/finances/export/',
    ),
    membershipFinanceSettlement: path(
        '/api/v1/schools/memberships/{schoolSlug}/finances/settlement/',
    ),
    membershipStudents: path(
        '/api/v1/schools/memberships/{schoolSlug}/students/',
    ),
    membershipStudentsWaitingInstructor: path(
        '/api/v1/schools/memberships/{schoolSlug}/students/waiting-instructor/',
    ),
    membershipStudentsPreferredInstructorQueue: path(
        '/api/v1/schools/memberships/{schoolSlug}/students/preferred-instructors/{instructorUuid}/queue/',
    ),
    membershipStudent: path(
        '/api/v1/schools/memberships/{schoolSlug}/students/{courseUuid}/',
    ),
    membershipStudentInstructor: path(
        '/api/v1/schools/memberships/{schoolSlug}/students/{courseUuid}/instructor/',
    ),
    membershipStudentInstructorProposals: path(
        '/api/v1/schools/memberships/{schoolSlug}/students/{courseUuid}/instructor-proposals/',
    ),
    membershipStudentInstructorProposalCancel: path(
        '/api/v1/schools/memberships/{schoolSlug}/students/{courseUuid}/instructor-proposals/{proposalUuid}/cancel/',
    ),
    membershipStudentReadiness: path(
        '/api/v1/schools/memberships/{schoolSlug}/students/{courseUuid}/readiness/',
    ),
    membershipInternalExamSheet: path(
        '/api/v1/schools/memberships/{schoolSlug}/students/{courseUuid}/exams/{examUuid}/sheet/',
    ),
    membershipStudentTheorySchedule: path(
        '/api/v1/schools/memberships/{schoolSlug}/students/{courseUuid}/theory-schedule/',
    ),
    membershipAuthorityParticipantsReport: path(
        '/api/v1/schools/memberships/{schoolSlug}/authority-reports/participants/',
    ),
    membershipAuthorityInternalExamReport: path(
        '/api/v1/schools/memberships/{schoolSlug}/authority-reports/internal-exams/',
    ),
    membershipAuthorityAnnualReport: path(
        '/api/v1/schools/memberships/{schoolSlug}/authority-reports/annual/',
    ),
    membershipAuthorityCompletedParticipantsReport: path(
        '/api/v1/schools/memberships/{schoolSlug}/authority-reports/completed-participants/',
    ),
    membershipStudentContract: path(
        '/api/v1/schools/memberships/{schoolSlug}/students/{courseUuid}/contract/',
    ),
    membershipStudentTheoryPractice: path(
        '/api/v1/schools/memberships/{schoolSlug}/students/{courseUuid}/theory-practice/',
    ),
    membershipStudentCompletionPackage: path(
        '/api/v1/schools/memberships/{schoolSlug}/students/{courseUuid}/completion-package/',
    ),
    membershipStudentInstallments: path(
        '/api/v1/schools/memberships/{schoolSlug}/students/{courseUuid}/installments/',
    ),
    membershipStudentInstallmentPayment: path(
        '/api/v1/schools/memberships/{schoolSlug}/students/{courseUuid}/installments/{installmentUuid}/payment/',
    ),
    membershipAnalytics: path(
        '/api/v1/schools/memberships/{schoolSlug}/analytics/',
    ),
    membershipAnalyticsFunnel: path(
        '/api/v1/schools/memberships/{schoolSlug}/analytics/funnel/',
    ),
    membershipTrainingFunnel: path(
        '/api/v1/schools/memberships/{schoolSlug}/analytics/training-funnel/',
    ),
    membershipOfficeTasks: path(
        '/api/v1/schools/memberships/{schoolSlug}/office-tasks/',
    ),
    membershipOfficeTask: path(
        '/api/v1/schools/memberships/{schoolSlug}/office-tasks/{taskUuid}/',
    ),
    membershipStudentLeads: path(
        '/api/v1/schools/memberships/{schoolSlug}/student-leads/',
    ),
    membershipStudentLead: path(
        '/api/v1/schools/memberships/{schoolSlug}/student-leads/{leadUuid}/',
    ),
    membershipInstructorSettlements: path(
        '/api/v1/schools/memberships/{schoolSlug}/instructor-settlements/',
    ),
    membershipTrainingRegister: path(
        '/api/v1/schools/memberships/{schoolSlug}/training-register/',
    ),
    membershipTheorySessions: path(
        '/api/v1/schools/memberships/{schoolSlug}/theory-sessions/',
    ),
    membershipTheorySession: path(
        '/api/v1/schools/memberships/{schoolSlug}/theory-sessions/{sessionUuid}/',
    ),
    membershipStudentCourseClosure: path(
        '/api/v1/schools/memberships/{schoolSlug}/students/{courseUuid}/closure/',
    ),
    membershipStudentCompletionCertificateDocument: path(
        '/api/v1/schools/memberships/{schoolSlug}/students/{courseUuid}/completion-certificate/document/',
    ),
    membershipStudentCompletionCertificate: path(
        '/api/v1/schools/memberships/{schoolSlug}/students/{courseUuid}/completion-certificate/',
    ),
    membershipStudentDocumentationCard: path(
        '/api/v1/schools/memberships/{schoolSlug}/students/{enrollmentUuid}/documentation-card/',
    ),
    membershipAnnouncements: path(
        '/api/v1/schools/memberships/{schoolSlug}/announcements/',
    ),
    membershipAnnouncement: path(
        '/api/v1/schools/memberships/{schoolSlug}/announcements/{announcementUuid}/',
    ),
    membershipReviews: path(
        '/api/v1/schools/memberships/{schoolSlug}/reviews/',
    ),
    chatThreads: path('/api/v1/schools/memberships/{schoolSlug}/chat/threads/'),
    studentChat: path(
        '/api/v1/schools/memberships/{schoolSlug}/students/{enrollmentUuid}/chat/',
    ),
    studentChatMessages: path(
        '/api/v1/schools/memberships/{schoolSlug}/students/{enrollmentUuid}/chat/messages/',
    ),
    studentChatRead: path(
        '/api/v1/schools/memberships/{schoolSlug}/students/{enrollmentUuid}/chat/read/',
    ),
    membershipVehicles: path(
        '/api/v1/schools/memberships/{schoolSlug}/vehicles/',
    ),
    membershipVehicle: path(
        '/api/v1/schools/memberships/{schoolSlug}/vehicles/{vehicleUuid}/',
    ),
    membershipVehicleDeactivate: path(
        '/api/v1/schools/memberships/{schoolSlug}/vehicles/{vehicleUuid}/deactivate/',
    ),
    membershipStaff: path('/api/v1/schools/memberships/{schoolSlug}/staff/'),
    membershipStaffMember: path(
        '/api/v1/schools/memberships/{schoolSlug}/staff/{staffUuid}/',
    ),
    membershipStaffWorkload: path(
        '/api/v1/schools/memberships/{schoolSlug}/staff/workload/',
    ),
    membershipJoinRequests: path(
        '/api/v1/schools/memberships/{schoolSlug}/join-requests/',
    ),
    membershipJoinRequestAction: path(
        '/api/v1/schools/memberships/{schoolSlug}/join-requests/{requestUuid}/{action}/',
    ),
    membershipBranches: path(
        '/api/v1/schools/memberships/{schoolSlug}/branches/',
    ),
    membershipBranchDetail: path(
        '/api/v1/schools/memberships/{schoolSlug}/branches/{branchUuid}/',
    ),
    membershipStaffPermissions: path(
        '/api/v1/schools/memberships/{schoolSlug}/staff/{staffUuid}/permissions/',
    ),
    membershipStaffBranches: path(
        '/api/v1/schools/memberships/{schoolSlug}/staff/{staffUuid}/branches/',
    ),
    membershipSettings: path(
        '/api/v1/schools/memberships/{schoolSlug}/settings/',
    ),
    membershipSettingsJoinCodeRotate: path(
        '/api/v1/schools/memberships/{schoolSlug}/settings/join-code/rotate/',
    ),
    membershipSettingsCoverImage: path(
        '/api/v1/schools/memberships/{schoolSlug}/settings/cover-image/',
    ),
    membershipSettingsLogo: path(
        '/api/v1/schools/memberships/{schoolSlug}/settings/logo/',
    ),
    membershipPracticalExamAttempts: path(
        '/api/v1/schools/memberships/{schoolSlug}/practical-exam-attempts/',
    ),
    connections: path('/api/v1/schools/connections/'),
    joinRequests: path('/api/v1/schools/join-requests/'),
    search: path('/api/v1/schools/search/'),
    publicSchool: path('/api/v1/schools/public/{schoolUuid}/'),
    publicSchoolReviews: path('/api/v1/schools/public/{schoolUuid}/reviews/'),
    publicSchoolBySlug: path('/api/v1/schools/public/by-slug/{schoolSlug}/'),
    publicCities: path('/api/v1/schools/public/cities/'),
    publicSchoolLeads: path('/api/v1/schools/public/school-leads/'),
    publicStudentLeads: path('/api/v1/schools/public/{schoolUuid}/leads/'),
    publicSitemap: path('/api/v1/schools/public/sitemap/'),
    courseOffer: path('/api/v1/schools/course-offers/{courseUuid}/'),
    courseOfferEnrollment: path(
        '/api/v1/schools/course-offers/{courseUuid}/enroll/',
    ),
} as const;
