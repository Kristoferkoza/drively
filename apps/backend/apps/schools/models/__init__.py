"""Public model exports for the schools app.

The domain models are split into small modules, but existing imports should use
``apps.schools.models`` so call sites stay decoupled from the internal layout.
"""

from .announcements import SchoolAnnouncement
from .availability import InstructorAvailabilitySlot, InstructorBookableLessonSlot
from .branches import Branch
from .chat import CourseChatMessage, CourseChatReadState
from .choices import (
    AvailabilityWeekday,
    CourseDocumentStatus,
    CourseDocumentType,
    CourseEnrollmentStatus,
    CourseExamKind,
    CourseExamStatus,
    CourseExamType,
    CourseInstructorAssignmentHistoryAction,
    CourseOfferVariantType,
    CoursePaymentProvider,
    CoursePaymentStatus,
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
    SchoolAnnouncementVisibility,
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
    VehicleTransmission,
)
from .documents import CourseDocument, CourseDocumentAttachment
from .enrollments import (
    CourseEnrollment,
    CourseInstructorAssignmentHistory,
    CourseRequirementStatus,
    InstructorAssignmentProposal,
)
from .exams import CourseExam
from .lesson_documentation import (
    LessonDocumentationAuditLog,
    LessonDocumentationReminder,
    LessonEntryAmendment,
    LessonOfficialEntry,
    LessonTeachingNote,
)
from .lessons import DrivingLesson
from .offers import SchoolCourseOffer, SchoolCourseTheoryOption, SchoolCourseVariant
from .payments import CoursePayment
from .reviews import SchoolReview
from .schools import DrivingSchool
from .services import DrivingHourBalance, SchoolService, SchoolServiceOrder
from .staff import (
    SchoolInstructor,
    SchoolStaffJoinRequest,
    SchoolStaffMembership,
    SchoolStaffMembershipAudit,
)
from .utils import (
    SCHOOL_JOIN_CODE_LENGTH,
    course_document_attachment_upload_path,
    generate_school_join_code,
    generate_unique_school_slug,
    polish_slugify,
)
from .vehicles import SchoolVehicle

__all__ = [
    "AvailabilityWeekday",
    "Branch",
    "CourseChatMessage",
    "CourseChatReadState",
    "CourseDocument",
    "CourseDocumentAttachment",
    "CourseDocumentStatus",
    "CourseDocumentType",
    "CourseEnrollment",
    "CourseInstructorAssignmentHistory",
    "CourseInstructorAssignmentHistoryAction",
    "CourseEnrollmentStatus",
    "CourseExam",
    "CourseExamKind",
    "CourseExamStatus",
    "CourseExamType",
    "CourseOfferVariantType",
    "CourseTheoryMode",
    "CoursePayment",
    "CoursePaymentProvider",
    "CoursePaymentStatus",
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
    "SchoolCourseTheoryOption",
    "SchoolCourseVariant",
    "SchoolInstructor",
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
    "VehicleTransmission",
    "course_document_attachment_upload_path",
    "generate_school_join_code",
    "generate_unique_school_slug",
    "polish_slugify",
]
