"""Public model exports for the schools app.

The domain models are split into small modules, but existing imports should use
``apps.schools.models`` so call sites stay decoupled from the internal layout.
"""

from .announcements import SchoolAnnouncement
from .availability import InstructorAvailabilitySlot, InstructorBookableLessonSlot
from .branches import Branch
from .certificates import (
    TrainingCompletionCertificate,
    TrainingCompletionCertificateRefusal,
)
from .chat import CourseChatMessage, CourseChatReadState
from .choices import (
    COURSE_PAYMENT_PAID_STATUSES,
    AvailabilityWeekday,
    CourseClosureReason,
    CourseDocumentStatus,
    CourseDocumentType,
    CourseEnrollmentSource,
    CourseEnrollmentStatus,
    CourseExamKind,
    CourseExamStatus,
    CourseExamType,
    CourseInstructorAssignmentHistoryAction,
    CourseOfferPriceSource,
    CourseOfferScopeItem,
    CourseOfferVariantType,
    CoursePaymentProvider,
    CoursePaymentStatus,
    CourseTheoryMode,
    DataSensitivity,
    DrivingHourBalanceStatus,
    DrivingLessonStatus,
    DrivingLessonTopic,
    FunnelEventType,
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
    SchoolLeadCity,
    SchoolLeadDeclineReason,
    SchoolLeadInstructorCount,
    SchoolLeadInterest,
    SchoolLeadSource,
    SchoolLeadStatus,
    SchoolMessageTemplateKind,
    SchoolReviewStatus,
    SchoolServiceFulfillmentType,
    SchoolServiceOrderFulfillmentStatus,
    SchoolServiceOrderStatus,
    SchoolServicePurchaseContext,
    SchoolServiceType,
    SchoolStaffJoinRequestStatus,
    SchoolStaffMembershipAuditAction,
    SchoolStaffMembershipStatus,
    SchoolVehicleStatus,
    StudentLeadStatus,
    TheoryAttendanceStatus,
    VehicleTransmission,
)
from .document_snapshots import GeneratedDocumentSnapshot
from .documents import CourseDocument, CourseDocumentAttachment
from .enrollments import (
    CourseEnrollment,
    CourseInstructorAssignmentHistory,
    CourseRequirementStatus,
    InstructorAssignmentProposal,
)
from .exams import CourseExam
from .funnel import FunnelEvent
from .installments import CourseInstallment
from .leads import SchoolLead
from .lesson_documentation import (
    LessonDocumentationAuditLog,
    LessonDocumentationReminder,
    LessonEntryAmendment,
    LessonOfficialEntry,
    LessonTeachingNote,
)
from .lessons import DrivingLesson
from .message_templates import SchoolMessageTemplate
from .offers import (
    SchoolCourseOffer,
    SchoolCourseOfferScope,
    SchoolCourseTheoryOption,
    SchoolCourseVariant,
)
from .office_tasks import OfficeTask
from .payments import CoursePayment
from .reviews import SchoolReview
from .schools import DrivingSchool
from .services import DrivingHourBalance, SchoolService, SchoolServiceOrder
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
)
from .vehicles import SchoolVehicle

__all__ = [
    "FunnelEvent",
    "FunnelEventType",
    "AvailabilityWeekday",
    "Branch",
    "CourseChatMessage",
    "CourseChatReadState",
    "CourseClosureReason",
    "CourseDocument",
    "CourseDocumentAttachment",
    "CourseDocumentStatus",
    "CourseDocumentType",
    "CourseEnrollment",
    "CourseInstructorAssignmentHistory",
    "CourseInstructorAssignmentHistoryAction",
    "CourseEnrollmentSource",
    "CourseEnrollmentStatus",
    "CourseExam",
    "CourseExamKind",
    "CourseExamStatus",
    "CourseExamType",
    "CourseOfferPriceSource",
    "CourseOfferScopeItem",
    "CourseOfferVariantType",
    "CourseTheoryMode",
    "CoursePayment",
    "CoursePaymentProvider",
    "CoursePaymentStatus",
    "COURSE_PAYMENT_PAID_STATUSES",
    "DataSensitivity",
    "CourseRequirementStatus",
    "DrivingHourBalance",
    "DrivingHourBalanceStatus",
    "DrivingLesson",
    "DrivingLessonStatus",
    "DrivingLessonTopic",
    "DrivingSchool",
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
    "InstructorAssignmentProposal",
    "InstructorAssignmentProposalReason",
    "InstructorAssignmentProposalStatus",
    "InstructorAvailabilitySlot",
    "InstructorBookableLessonSlot",
    "SCHOOL_JOIN_CODE_LENGTH",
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
    "SchoolReview",
    "SchoolReviewStatus",
    "SchoolService",
    "SchoolServiceFulfillmentType",
    "SchoolServiceOrder",
    "SchoolServiceOrderFulfillmentStatus",
    "SchoolServiceOrderStatus",
    "SchoolServicePurchaseContext",
    "SchoolServiceType",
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
    "CourseInstallment",
    "GeneratedDocumentSnapshot",
    "OfficeTask",
    "SchoolMessageTemplate",
    "SchoolMessageTemplateKind",
    "OfficeTaskStatus",
    "TrainingCompletionCertificate",
    "TrainingCompletionCertificateRefusal",
    "VehicleTransmission",
    "course_document_attachment_upload_path",
    "generate_school_join_code",
    "generate_unique_school_slug",
    "polish_slugify",
]
