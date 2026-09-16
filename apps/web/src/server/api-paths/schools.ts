import { routePath } from '@/lib/routes/path';

export const schoolsApiPaths = {
    // The prefix the document proxy slices off an attachment address.
    attachmentsRoot: routePath('/api/v1/schools/'),
    memberships: routePath('/api/v1/schools/memberships/'),
    membership: routePath('/api/v1/schools/memberships/{schoolSlug}/'),
    membershipDashboard: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/dashboard/',
    ),
    membershipOperationsInbox: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/operations/inbox/',
    ),
    membershipCalendarRange: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/calendar/range/',
    ),
    membershipCalendarBookableSlots: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/calendar/bookable-slots/',
    ),
    membershipCalendarBookableSlotsGeneratePreview: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/calendar/bookable-slots/generate-preview/',
    ),
    membershipCalendarBookableSlotsGenerateCommit: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/calendar/bookable-slots/generate-commit/',
    ),
    membershipCalendarBookableSlot: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/calendar/bookable-slots/{slotUuid}/',
    ),
    membershipCalendarInstructorPreferences: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/calendar/instructor-preferences/',
    ),
    membershipLessons: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/lessons/',
    ),
    membershipLessonOptions: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/lessons/options/',
    ),
    membershipLessonBackdated: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/lessons/backdated/',
    ),
    membershipLessonAvailableSlots: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/lessons/available-slots/',
    ),
    membershipLesson: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/lessons/{lessonUuid}/',
    ),
    membershipLessonCancel: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/lessons/{lessonUuid}/cancel/',
    ),
    membershipLessonComplete: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/lessons/{lessonUuid}/complete/',
    ),
    membershipLessonDocumentation: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/lessons/{lessonUuid}/documentation/',
    ),
    membershipLessonDocumentationSignInstructor: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/lessons/{lessonUuid}/documentation/sign/instructor/',
    ),
    membershipLessonDocumentationSignStudent: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/lessons/{lessonUuid}/documentation/sign/student/',
    ),
    membershipLessonDocumentationLock: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/lessons/{lessonUuid}/documentation/lock/',
    ),
    membershipLessonDocumentationAuditLog: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/lessons/{lessonUuid}/documentation/audit-log/',
    ),
    membershipLessonDocumentationOutstanding: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/lessons/documentation/outstanding/',
    ),
    membershipLessonDocumentationExport: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/lessons/{lessonUuid}/documentation/export/',
    ),
    membershipLessonDocumentationAmendments: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/lessons/{lessonUuid}/documentation/amendments/',
    ),
    membershipLessonDocumentationAmendmentApprove: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/lessons/{lessonUuid}/documentation/amendments/{amendmentUuid}/approve/',
    ),
    membershipLessonDocumentationAmendmentReject: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/lessons/{lessonUuid}/documentation/amendments/{amendmentUuid}/reject/',
    ),
    membershipLessonNoShow: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/lessons/{lessonUuid}/no-show/',
    ),
    membershipAvailability: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/availability/',
    ),
    membershipOwnAvailability: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/availability/me/',
    ),
    membershipOwnAvailabilityPreview: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/availability/me/preview/',
    ),
    membershipOwnAvailabilityDateExceptions: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/availability/me/date-exceptions/',
    ),
    membershipOwnAvailabilityDateException: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/availability/me/date-exceptions/{exceptionUuid}/',
    ),
    membershipInstructorAvailabilityPreview: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/availability/instructors/{instructorUuid}/preview/',
    ),
    membershipInstructorAvailabilityDateExceptions: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/availability/instructors/{instructorUuid}/date-exceptions/',
    ),
    membershipInstructorAvailabilityDateException: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/availability/instructors/{instructorUuid}/date-exceptions/{exceptionUuid}/',
    ),
    membershipCourseOffers: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/course-offers/',
    ),
    membershipCourseOffer: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/course-offers/{offerUuid}/',
    ),
    membershipCourseOfferDeactivate: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/course-offers/{offerUuid}/deactivate/',
    ),
    membershipServices: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/services/',
    ),
    membershipService: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/services/{serviceUuid}/',
    ),
    membershipServiceDeactivate: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/services/{serviceUuid}/deactivate/',
    ),
    membershipServiceOrders: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/service-orders/',
    ),
    membershipServiceOrder: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/service-orders/{orderUuid}/',
    ),
    membershipDocuments: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/documents/',
    ),
    membershipDocument: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/documents/{documentUuid}/',
    ),
    membershipDocumentUpload: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/documents/{documentUuid}/upload/',
    ),
    membershipDocumentAttachment: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/documents/{documentUuid}/attachments/{attachmentUuid}/',
    ),
    membershipExams: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/exams/',
    ),
    membershipExamExaminerOptions: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/exams/examiner-options/',
    ),
    membershipExamStudentOptions: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/exams/student-options/',
    ),
    membershipExam: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/exams/{examUuid}/',
    ),
    membershipFinances: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/finances/',
    ),
    membershipFinancesManagerial: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/finances/managerial/',
    ),
    membershipFinancesExport: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/finances/export/',
    ),
    membershipFinanceSettlement: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/finances/settlement/',
    ),
    membershipSellerAccount: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/finances/seller-account/',
    ),
    membershipStudents: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/students/',
    ),
    membershipStudentTheoryAccess: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/students/{courseUuid}/theory-access/',
    ),
    membershipStudentInvitation: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/students/{courseUuid}/invitation/',
    ),
    membershipStudentEnrollments: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/students/enrollments/',
    ),
    membershipStudentsWaitingInstructor: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/students/waiting-instructor/',
    ),
    membershipStudentsPreferredInstructorQueue: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/students/preferred-instructors/{instructorUuid}/queue/',
    ),
    membershipStudent: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/students/{courseUuid}/',
    ),
    membershipStudentInstructor: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/students/{courseUuid}/instructor/',
    ),
    membershipStudentInstructorProposals: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/students/{courseUuid}/instructor-proposals/',
    ),
    membershipStudentInstructorProposalCancel: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/students/{courseUuid}/instructor-proposals/{proposalUuid}/cancel/',
    ),
    membershipStudentReadiness: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/students/{courseUuid}/readiness/',
    ),
    membershipInternalExamSheet: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/students/{courseUuid}/exams/{examUuid}/sheet/',
    ),
    membershipStudentTheorySchedule: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/students/{courseUuid}/theory-schedule/',
    ),
    membershipAuthorityParticipantsReport: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/authority-reports/participants/',
    ),
    membershipAuthorityAnnualReport: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/authority-reports/annual/',
    ),
    membershipStudentContract: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/students/{courseUuid}/contract/',
    ),
    membershipStudentTheoryPractice: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/students/{courseUuid}/theory-practice/',
    ),
    membershipStudentCompletionPackage: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/students/{courseUuid}/completion-package/',
    ),
    membershipStudentInstallments: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/students/{courseUuid}/installments/',
    ),
    membershipStudentInstallment: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/students/{courseUuid}/installments/{installmentUuid}/',
    ),
    membershipStudentInstallmentPayment: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/students/{courseUuid}/installments/{installmentUuid}/payment/',
    ),
    membershipAnalytics: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/analytics/',
    ),
    membershipAnalyticsFunnel: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/analytics/funnel/',
    ),
    membershipTrainingFunnel: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/analytics/training-funnel/',
    ),
    membershipStudentPipeline: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/analytics/student-pipeline/',
    ),
    membershipServiceSla: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/analytics/service-sla/',
    ),
    membershipDocumentationReport: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/analytics/documentation/',
    ),
    membershipFleetReport: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/analytics/fleet/',
    ),
    membershipReviewQuality: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/analytics/review-quality/',
    ),
    membershipCapacityPlan: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/analytics/capacity-plan/',
    ),
    membershipReceivablesAging: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/analytics/receivables-aging/',
    ),
    membershipOfficeTasks: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/office-tasks/',
    ),
    membershipOfficeTask: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/office-tasks/{taskUuid}/',
    ),
    membershipStudentLeads: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/student-leads/',
    ),
    membershipStudentLead: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/student-leads/{leadUuid}/',
    ),
    membershipInstructorSettlements: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/instructor-settlements/',
    ),
    membershipTrainingRegister: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/training-register/',
    ),
    membershipDocumentBulkExport: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/documents/bulk-export/',
    ),
    membershipTheorySessions: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/theory-sessions/',
    ),
    membershipTheorySession: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/theory-sessions/{sessionUuid}/',
    ),
    membershipTheorySessionInstructors: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/theory-sessions/instructors/',
    ),
    membershipStudentCourseClosure: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/students/{courseUuid}/closure/',
    ),
    membershipStudentCompletionCertificateDocument: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/students/{courseUuid}/completion-certificate/document/',
    ),
    membershipStudentCompletionCertificate: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/students/{courseUuid}/completion-certificate/',
    ),
    membershipStudentDocumentationCard: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/students/{enrollmentUuid}/documentation-card/',
    ),
    membershipAnnouncements: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/announcements/',
    ),
    membershipAnnouncement: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/announcements/{announcementUuid}/',
    ),
    membershipReviews: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/reviews/',
    ),
    chatThreads: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/chat/threads/',
    ),
    studentChat: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/students/{enrollmentUuid}/chat/',
    ),
    studentChatMessages: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/students/{enrollmentUuid}/chat/messages/',
    ),
    studentChatRead: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/students/{enrollmentUuid}/chat/read/',
    ),
    studentChatMessageReport: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/students/{enrollmentUuid}/chat/messages/{messageUuid}/report/',
    ),
    membershipVehicles: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/vehicles/',
    ),
    membershipVehicle: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/vehicles/{vehicleUuid}/',
    ),
    membershipVehicleDeactivate: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/vehicles/{vehicleUuid}/deactivate/',
    ),
    membershipStaff: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/staff/',
    ),
    membershipStaffMember: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/staff/{staffUuid}/',
    ),
    membershipStaffWorkload: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/staff/workload/',
    ),
    membershipJoinRequests: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/join-requests/',
    ),
    membershipJoinRequestAction: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/join-requests/{requestUuid}/{action}/',
    ),
    membershipBranches: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/branches/',
    ),
    membershipBranchDetail: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/branches/{branchUuid}/',
    ),
    membershipPermissionCatalog: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/staff/permission-catalog/',
    ),
    membershipStaffPermissions: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/staff/{staffUuid}/permissions/',
    ),
    membershipStaffStatus: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/staff/{staffUuid}/status/',
    ),
    membershipStaffCertificates: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/staff/{staffUuid}/certificates/',
    ),
    membershipStaffMembershipAudit: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/staff/{staffUuid}/membership-audit/',
    ),
    membershipSettings: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/settings/',
    ),
    membershipSettingsJoinCodeRotate: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/settings/join-code/rotate/',
    ),
    membershipSettingsCoverImage: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/settings/cover-image/',
    ),
    membershipSettingsLogo: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/settings/logo/',
    ),
    membershipPracticalExamAttempts: routePath(
        '/api/v1/schools/memberships/{schoolSlug}/practical-exam-attempts/',
    ),
    connections: routePath('/api/v1/schools/connections/'),
    joinRequests: routePath('/api/v1/schools/join-requests/'),
    search: routePath('/api/v1/schools/search/'),
    publicSchool: routePath('/api/v1/schools/public/{schoolUuid}/'),
    publicSchoolReviews: routePath(
        '/api/v1/schools/public/{schoolUuid}/reviews/',
    ),
    publicSchoolBySlug: routePath(
        '/api/v1/schools/public/by-slug/{schoolSlug}/',
    ),
    publicCities: routePath('/api/v1/schools/public/cities/'),
    publicSchoolLeads: routePath('/api/v1/schools/public/school-leads/'),
    publicFunnelEvents: routePath('/api/v1/schools/public/funnel-events/'),
    publicStudentLeads: routePath('/api/v1/schools/public/{schoolUuid}/leads/'),
    publicSitemap: routePath('/api/v1/schools/public/sitemap/'),
    courseOffer: routePath('/api/v1/schools/course-offers/{courseUuid}/'),
    courseOfferEnrollment: routePath(
        '/api/v1/schools/course-offers/{courseUuid}/enroll/',
    ),
} as const;
