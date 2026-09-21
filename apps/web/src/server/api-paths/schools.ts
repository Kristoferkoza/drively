import { apiPath } from '@/lib/routes/path';

export const schoolsApiPaths = {
    memberships: apiPath('/api/v1/schools/memberships/'),
    membership: apiPath('/api/v1/schools/memberships/{schoolSlug}/'),
    membershipDashboard: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/dashboard/',
    ),
    membershipOperationsInbox: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/operations/inbox/',
    ),
    membershipCalendarRange: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/calendar/range/',
    ),
    membershipCalendarBookableSlots: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/calendar/bookable-slots/',
    ),
    membershipCalendarBookableSlotsGeneratePreview: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/calendar/bookable-slots/generate-preview/',
    ),
    membershipCalendarBookableSlotsGenerateCommit: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/calendar/bookable-slots/generate-commit/',
    ),
    membershipCalendarBookableSlot: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/calendar/bookable-slots/{slotUuid}/',
    ),
    membershipCalendarInstructorPreferences: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/calendar/instructor-preferences/',
    ),
    membershipLessons: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/lessons/',
    ),
    membershipLessonOptions: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/lessons/options/',
    ),
    membershipLessonBackdated: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/lessons/backdated/',
    ),
    membershipLessonAvailableSlots: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/lessons/available-slots/',
    ),
    membershipLesson: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/lessons/{lessonUuid}/',
    ),
    membershipLessonCancel: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/lessons/{lessonUuid}/cancel/',
    ),
    membershipLessonComplete: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/lessons/{lessonUuid}/complete/',
    ),
    membershipLessonDocumentation: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/lessons/{lessonUuid}/documentation/',
    ),
    membershipLessonDocumentationSignInstructor: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/lessons/{lessonUuid}/documentation/sign/instructor/',
    ),
    membershipLessonDocumentationSignStudent: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/lessons/{lessonUuid}/documentation/sign/student/',
    ),
    membershipLessonDocumentationLock: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/lessons/{lessonUuid}/documentation/lock/',
    ),
    membershipLessonDocumentationAuditLog: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/lessons/{lessonUuid}/documentation/audit-log/',
    ),
    membershipLessonDocumentationOutstanding: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/lessons/documentation/outstanding/',
    ),
    membershipLessonDocumentationExport: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/lessons/{lessonUuid}/documentation/export/',
    ),
    membershipLessonDocumentationAmendments: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/lessons/{lessonUuid}/documentation/amendments/',
    ),
    membershipLessonDocumentationAmendmentApprove: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/lessons/{lessonUuid}/documentation/amendments/{amendmentUuid}/approve/',
    ),
    membershipLessonDocumentationAmendmentReject: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/lessons/{lessonUuid}/documentation/amendments/{amendmentUuid}/reject/',
    ),
    membershipLessonNoShow: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/lessons/{lessonUuid}/no-show/',
    ),
    membershipAvailability: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/availability/',
    ),
    membershipOwnAvailability: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/availability/me/',
    ),
    membershipOwnAvailabilityPreview: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/availability/me/preview/',
    ),
    membershipOwnAvailabilityDateExceptions: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/availability/me/date-exceptions/',
    ),
    membershipOwnAvailabilityDateException: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/availability/me/date-exceptions/{exceptionUuid}/',
    ),
    membershipInstructorAvailabilityPreview: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/availability/instructors/{instructorUuid}/preview/',
    ),
    membershipInstructorAvailabilityDateExceptions: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/availability/instructors/{instructorUuid}/date-exceptions/',
    ),
    membershipInstructorAvailabilityDateException: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/availability/instructors/{instructorUuid}/date-exceptions/{exceptionUuid}/',
    ),
    membershipCourseOffers: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/course-offers/',
    ),
    membershipCourseOffer: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/course-offers/{offerUuid}/',
    ),
    membershipCourseOfferDeactivate: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/course-offers/{offerUuid}/deactivate/',
    ),
    membershipServices: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/services/',
    ),
    membershipService: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/services/{serviceUuid}/',
    ),
    membershipServiceDeactivate: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/services/{serviceUuid}/deactivate/',
    ),
    membershipServiceOrders: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/service-orders/',
    ),
    membershipServiceOrder: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/service-orders/{orderUuid}/',
    ),
    membershipDocuments: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/documents/',
    ),
    membershipDocument: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/documents/{documentUuid}/',
    ),
    membershipExams: apiPath('/api/v1/schools/memberships/{schoolSlug}/exams/'),
    membershipExamExaminerOptions: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/exams/examiner-options/',
    ),
    membershipExamStudentOptions: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/exams/student-options/',
    ),
    membershipExam: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/exams/{examUuid}/',
    ),
    membershipFinances: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/finances/',
    ),
    membershipFinancesManagerial: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/finances/managerial/',
    ),
    membershipFinancesExport: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/finances/export/',
    ),
    membershipFinanceSettlement: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/finances/settlement/',
    ),
    membershipSellerAccount: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/finances/seller-account/',
    ),
    membershipStudents: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/students/',
    ),
    membershipStudentTheoryAccess: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/students/{courseUuid}/theory-access/',
    ),
    membershipStudentInvitation: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/students/{courseUuid}/invitation/',
    ),
    membershipStudentEnrollments: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/students/enrollments/',
    ),
    membershipStudentsWaitingInstructor: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/students/waiting-instructor/',
    ),
    membershipStudentsPreferredInstructorQueue: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/students/preferred-instructors/{instructorUuid}/queue/',
    ),
    membershipStudent: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/students/{courseUuid}/',
    ),
    membershipStudentInstructor: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/students/{courseUuid}/instructor/',
    ),
    membershipStudentInstructorProposals: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/students/{courseUuid}/instructor-proposals/',
    ),
    membershipStudentInstructorProposalCancel: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/students/{courseUuid}/instructor-proposals/{proposalUuid}/cancel/',
    ),
    membershipStudentReadiness: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/students/{courseUuid}/readiness/',
    ),
    membershipInternalExamSheet: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/students/{courseUuid}/exams/{examUuid}/sheet/',
    ),
    membershipStudentTheorySchedule: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/students/{courseUuid}/theory-schedule/',
    ),
    membershipAuthorityParticipantsReport: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/authority-reports/participants/',
    ),
    membershipAuthorityAnnualReport: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/authority-reports/annual/',
    ),
    membershipStudentContract: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/students/{courseUuid}/contract/',
    ),
    membershipStudentTheoryPractice: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/students/{courseUuid}/theory-practice/',
    ),
    membershipStudentCompletionPackage: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/students/{courseUuid}/completion-package/',
    ),
    membershipStudentInstallments: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/students/{courseUuid}/installments/',
    ),
    membershipStudentInstallment: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/students/{courseUuid}/installments/{installmentUuid}/',
    ),
    membershipStudentInstallmentPayment: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/students/{courseUuid}/installments/{installmentUuid}/payment/',
    ),
    membershipAnalytics: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/analytics/',
    ),
    membershipAnalyticsFunnel: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/analytics/funnel/',
    ),
    membershipTrainingFunnel: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/analytics/training-funnel/',
    ),
    membershipStudentPipeline: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/analytics/student-pipeline/',
    ),
    membershipServiceSla: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/analytics/service-sla/',
    ),
    membershipDocumentationReport: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/analytics/documentation/',
    ),
    membershipFleetReport: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/analytics/fleet/',
    ),
    membershipReviewQuality: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/analytics/review-quality/',
    ),
    membershipCapacityPlan: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/analytics/capacity-plan/',
    ),
    membershipReceivablesAging: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/analytics/receivables-aging/',
    ),
    membershipOfficeTasks: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/office-tasks/',
    ),
    membershipOfficeTask: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/office-tasks/{taskUuid}/',
    ),
    membershipStudentLeads: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/student-leads/',
    ),
    membershipStudentLead: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/student-leads/{leadUuid}/',
    ),
    membershipInstructorSettlements: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/instructor-settlements/',
    ),
    membershipTrainingRegister: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/training-register/',
    ),
    membershipDocumentBulkExport: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/documents/bulk-export/',
    ),
    membershipDocumentBulkDownload: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/documents/bulk-export/download/',
    ),
    membershipTheorySessions: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/theory-sessions/',
    ),
    membershipTheorySession: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/theory-sessions/{sessionUuid}/',
    ),
    membershipTheorySessionInstructors: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/theory-sessions/instructors/',
    ),
    membershipStudentCourseClosure: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/students/{courseUuid}/closure/',
    ),
    membershipStudentCompletionCertificateDocument: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/students/{courseUuid}/completion-certificate/document/',
    ),
    membershipStudentCompletionCertificate: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/students/{courseUuid}/completion-certificate/',
    ),
    membershipStudentDocumentationCard: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/students/{enrollmentUuid}/documentation-card/',
    ),
    membershipAnnouncements: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/announcements/',
    ),
    membershipAnnouncement: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/announcements/{announcementUuid}/',
    ),
    membershipReviews: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/reviews/',
    ),
    chatThreads: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/chat/threads/',
    ),
    studentChat: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/students/{enrollmentUuid}/chat/',
    ),
    studentChatMessages: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/students/{enrollmentUuid}/chat/messages/',
    ),
    studentChatRead: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/students/{enrollmentUuid}/chat/read/',
    ),
    studentChatMessageReport: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/students/{enrollmentUuid}/chat/messages/{messageUuid}/report/',
    ),
    membershipVehicles: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/vehicles/',
    ),
    membershipVehicle: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/vehicles/{vehicleUuid}/',
    ),
    membershipVehicleDeactivate: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/vehicles/{vehicleUuid}/deactivate/',
    ),
    membershipStaff: apiPath('/api/v1/schools/memberships/{schoolSlug}/staff/'),
    membershipStaffMember: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/staff/{staffUuid}/',
    ),
    membershipStaffWorkload: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/staff/workload/',
    ),
    membershipJoinRequests: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/join-requests/',
    ),
    membershipJoinRequestAction: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/join-requests/{requestUuid}/{action}/',
    ),
    membershipBranches: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/branches/',
    ),
    membershipBranchDetail: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/branches/{branchUuid}/',
    ),
    membershipPermissionCatalog: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/staff/permission-catalog/',
    ),
    membershipStaffPermissions: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/staff/{staffUuid}/permissions/',
    ),
    membershipStaffStatus: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/staff/{staffUuid}/status/',
    ),
    membershipStaffCertificates: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/staff/{staffUuid}/certificates/',
    ),
    membershipStaffMembershipAudit: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/staff/{staffUuid}/membership-audit/',
    ),
    membershipSettings: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/settings/',
    ),
    membershipSettingsJoinCodeRotate: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/settings/join-code/rotate/',
    ),
    membershipSettingsCoverImage: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/settings/cover-image/',
    ),
    membershipSettingsLogo: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/settings/logo/',
    ),
    membershipPracticalExamAttempts: apiPath(
        '/api/v1/schools/memberships/{schoolSlug}/practical-exam-attempts/',
    ),
    connections: apiPath('/api/v1/schools/connections/'),
    joinRequests: apiPath('/api/v1/schools/join-requests/'),
    search: apiPath('/api/v1/schools/search/'),
    publicSchool: apiPath('/api/v1/schools/public/{schoolUuid}/'),
    publicSchoolReviews: apiPath(
        '/api/v1/schools/public/{schoolUuid}/reviews/',
    ),
    publicSchoolBySlug: apiPath('/api/v1/schools/public/by-slug/{schoolSlug}/'),
    publicCities: apiPath('/api/v1/schools/public/cities/'),
    publicSchoolLeads: apiPath('/api/v1/schools/public/school-leads/'),
    publicFunnelEvents: apiPath('/api/v1/schools/public/funnel-events/'),
    publicStudentLeads: apiPath('/api/v1/schools/public/{schoolUuid}/leads/'),
    publicSitemap: apiPath('/api/v1/schools/public/sitemap/'),
    courseOffer: apiPath('/api/v1/schools/course-offers/{courseUuid}/'),
    courseOfferEnrollment: apiPath(
        '/api/v1/schools/course-offers/{courseUuid}/enroll/',
    ),
} as const;
