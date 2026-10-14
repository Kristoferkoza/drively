"""Public model exports for the schools app.

The domain models are split into small modules, but call sites import ``apps.schools.models`` so they stay decoupled from the internal layout.
"""

from .announcements import SchoolAnnouncement
from .availability import InstructorAvailabilitySlot, InstructorBookableLessonSlot
from .branches import Branch
from .candidate_profiles import CandidateProfile
from .certificates import (
    TrainingCompletionCertificate,
    TrainingCompletionCertificateRefusal,
)
from .chat import CourseChatMessage, CourseChatReadState
from .choices import (
    COURSE_PAYMENT_PAID_STATUSES,
    AvailabilityWeekday,
    CandidateProfileStatus,
    CourseClosureReason,
    CourseDocumentStatus,
    CourseDocumentType,
    CourseEnrollmentSource,
    CourseEnrollmentStatus,
    CourseExamKind,
    CourseExamStatus,
    CourseExamType,
    CourseInstructorAssignmentHistoryAction,
    CourseOfferVariantType,
    CoursePaymentProvider,
    CoursePaymentStatus,
    CourseSettlementState,
    CourseTheoryMode,
    DrivingHourBalanceStatus,
    DrivingLessonStatus,
    DrivingLessonTopic,
    InstructorAssignmentProposalReason,
    InstructorAssignmentProposalStatus,
    LessonDocumentationAuditAction,
    LessonDocumentationReminderLevel,
    LessonEntryAmendmentStatus,
    LessonOfficialEntryStatus,
    LessonSignatureMethod,
    LessonTeachingNoteVisibility,
    OfficeTaskStatus,
    SchoolAnnouncementVisibility,
    SchoolMessageTemplateKind,
    SchoolReviewStatus,
    SchoolServiceFulfillmentType,
    SchoolServiceOrderFulfillmentStatus,
    SchoolServiceOrderStatus,
    SchoolServicePurchaseContext,
    SchoolServiceType,
    SchoolStaffDataScope,
    SchoolStaffJoinRequestStatus,
    SchoolStaffMembershipAuditAction,
    SchoolStaffMembershipStatus,
    SchoolVehicleStatus,
    VehicleTransmission,
)
from .document_snapshots import GeneratedDocumentSnapshot
from .documents import CourseDocument
from .driving_hour_balances import DrivingHourBalance
from .enrollments import CourseEnrollment, CourseRequirementStatus
from .exams import CourseExam
from .funnel import FunnelEvent
from .installments import CourseInstallment
from .instructor_assignments import CourseInstructorAssignmentHistory, InstructorAssignmentProposal
from .leads import SchoolLead
from .lesson_documentation import (
    LessonDocumentationAuditLog,
    LessonOfficialEntry,
    LessonTeachingNote,
)
from .lesson_documentation_amendments import LessonDocumentationReminder, LessonEntryAmendment
from .lessons import DrivingLesson, find_active_enrollment_for_balance
from .message_templates import SchoolMessageTemplate
from .moderation import ContentReport, ContentReportReason, ContentReportStatus
from .offers import (
    SchoolCourseOffer,
    SchoolCourseOfferScope,
    SchoolCourseTheoryOption,
    SchoolCourseVariant,
)
from .office_choices import (
    CourseOfferPriceSource,
    CourseOfferScopeItem,
    DataSensitivity,
    FunnelEventType,
    OperationsInboxBucket,
    OperationsInboxEventType,
    SchoolLeadCity,
    SchoolLeadDeclineReason,
    SchoolLeadInstructorCount,
    SchoolLeadInterest,
    SchoolLeadSource,
    SchoolLeadStatus,
    StudentLeadStatus,
    TheoryAttendanceStatus,
)
from .office_tasks import OfficeTask
from .payments import CoursePayment
from .practice_hours import CoursePracticeHoursAddition
from .reviews import SchoolReview
from .schools import DrivingSchool
from .services import SchoolService, SchoolServiceOrder
from .staff import (
    SchoolStaffJoinRequest,
    SchoolStaffMembership,
    SchoolStaffMembershipAudit,
)
from .student_leads import StudentLead
from .theory import TheoryAttendance, TheorySession
from .utils import (
    SCHOOL_JOIN_CODE_LENGTH,
    course_document_attachment_upload_path,
    generate_school_join_code,
    generate_unique_school_slug,
    polish_slugify,
    private_document_storage,
)
from .vehicles import SchoolVehicle

__all__ = [
    "COURSE_PAYMENT_PAID_STATUSES",
    "SCHOOL_JOIN_CODE_LENGTH",
    "AvailabilityWeekday",
    "Branch",
    "CandidateProfile",
    "CandidateProfileStatus",
    "ContentReport",
    "ContentReportReason",
    "ContentReportStatus",
    "CourseChatMessage",
    "CourseChatReadState",
    "CourseClosureReason",
    "CourseDocument",
    "CourseDocumentStatus",
    "CourseDocumentType",
    "CourseEnrollment",
    "CourseEnrollmentSource",
    "CourseEnrollmentStatus",
    "CourseExam",
    "CourseExamKind",
    "CourseExamStatus",
    "CourseExamType",
    "CourseInstallment",
    "CourseInstructorAssignmentHistory",
    "CourseInstructorAssignmentHistoryAction",
    "CourseOfferPriceSource",
    "CourseOfferScopeItem",
    "CourseOfferVariantType",
    "CoursePayment",
    "CoursePaymentProvider",
    "CoursePaymentStatus",
    "CoursePracticeHoursAddition",
    "CourseRequirementStatus",
    "CourseSettlementState",
    "CourseTheoryMode",
    "DataSensitivity",
    "DrivingHourBalance",
    "DrivingHourBalanceStatus",
    "DrivingLesson",
    "DrivingLessonStatus",
    "DrivingLessonTopic",
    "DrivingSchool",
    "FunnelEvent",
    "FunnelEventType",
    "GeneratedDocumentSnapshot",
    "InstructorAssignmentProposal",
    "InstructorAssignmentProposalReason",
    "InstructorAssignmentProposalStatus",
    "InstructorAvailabilitySlot",
    "InstructorBookableLessonSlot",
    "LessonDocumentationAuditAction",
    "LessonDocumentationAuditLog",
    "LessonDocumentationReminder",
    "LessonDocumentationReminderLevel",
    "LessonEntryAmendment",
    "LessonEntryAmendmentStatus",
    "LessonOfficialEntry",
    "LessonOfficialEntryStatus",
    "LessonSignatureMethod",
    "LessonTeachingNote",
    "LessonTeachingNoteVisibility",
    "OfficeTask",
    "OfficeTaskStatus",
    "OperationsInboxBucket",
    "OperationsInboxEventType",
    "SchoolAnnouncement",
    "SchoolAnnouncementVisibility",
    "SchoolCourseOffer",
    "SchoolCourseOfferScope",
    "SchoolCourseTheoryOption",
    "SchoolCourseVariant",
    "SchoolLead",
    "SchoolLeadCity",
    "SchoolLeadDeclineReason",
    "SchoolLeadInstructorCount",
    "SchoolLeadInterest",
    "SchoolLeadSource",
    "SchoolLeadStatus",
    "SchoolMessageTemplate",
    "SchoolMessageTemplateKind",
    "SchoolReview",
    "SchoolReviewStatus",
    "SchoolService",
    "SchoolServiceFulfillmentType",
    "SchoolServiceOrder",
    "SchoolServiceOrderFulfillmentStatus",
    "SchoolServiceOrderStatus",
    "SchoolServicePurchaseContext",
    "SchoolServiceType",
    "SchoolStaffDataScope",
    "SchoolStaffJoinRequest",
    "SchoolStaffJoinRequestStatus",
    "SchoolStaffMembership",
    "SchoolStaffMembershipAudit",
    "SchoolStaffMembershipAuditAction",
    "SchoolStaffMembershipStatus",
    "SchoolVehicle",
    "SchoolVehicleStatus",
    "StudentLead",
    "StudentLeadStatus",
    "TheoryAttendance",
    "TheoryAttendanceStatus",
    "TheorySession",
    "TrainingCompletionCertificate",
    "TrainingCompletionCertificateRefusal",
    "VehicleTransmission",
    "course_document_attachment_upload_path",
    "find_active_enrollment_for_balance",
    "generate_school_join_code",
    "generate_unique_school_slug",
    "polish_slugify",
    "private_document_storage",
]
