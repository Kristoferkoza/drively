"""School panel administration and overview routes."""

from django.urls import path

from ..api.authority_report import (
    SchoolAuthorityAnnualReportView,
    SchoolAuthorityParticipantsReportView,
)
from ..api.candidate_profiles import SchoolCandidateProfileActionView
from ..api.completion_certificates import (
    SchoolStudentCompletionCertificateDocumentView,
    SchoolStudentCompletionCertificateView,
)
from ..api.completion_package import SchoolStudentCompletionPackageView
from ..api.course_closure import SchoolStudentCourseClosureView
from ..api.document_bulk_export import SchoolDocumentBulkDownloadView, SchoolDocumentBulkExportView
from ..api.document_snapshots import SchoolStudentDocumentHistoryView
from ..api.installments import (
    SchoolStudentInstallmentDetailView,
    SchoolStudentInstallmentPaymentView,
    SchoolStudentInstallmentsView,
)
from ..api.practice_hours import SchoolStudentPracticeHoursView
from ..api.student_contract import SchoolStudentContractView
from ..api.student_instructors import (
    SchoolPreferredInstructorQueueView,
    SchoolStudentInstructorAssignmentView,
    SchoolStudentInstructorProposalCancelView,
    SchoolStudentInstructorProposalView,
    SchoolStudentWaitingInstructorListView,
)
from ..api.student_theory_access import SchoolStudentTheoryAccessView
from ..api.students import (
    SchoolStudentDetailView,
    SchoolStudentEnrollmentCreateView,
    SchoolStudentInvitationView,
    SchoolStudentListView,
    SchoolStudentReadinessView,
)
from ..api.theory_practice import SchoolStudentTheoryPracticeView
from ..api.theory_schedule import SchoolStudentTheoryScheduleView

urlpatterns = [
    path(
        "memberships/<slug:school_uuid>/students/",
        SchoolStudentListView.as_view(),
        name="school-student-list",
    ),
    path(
        "memberships/<slug:school_uuid>/students/<uuid:enrollment_uuid>/theory-access/",
        SchoolStudentTheoryAccessView.as_view(),
        name="school-student-theory-access",
    ),
    path(
        "memberships/<slug:school_uuid>/students/<uuid:enrollment_uuid>/invitation/",
        SchoolStudentInvitationView.as_view(),
        name="school-student-invitation",
    ),
    path(
        "memberships/<slug:school_uuid>/students/enrollments/",
        SchoolStudentEnrollmentCreateView.as_view(),
        name="school-student-enrollment-create",
    ),
    path(
        "memberships/<slug:school_uuid>/students/waiting-instructor/",
        SchoolStudentWaitingInstructorListView.as_view(),
        name="school-student-waiting-instructor-list",
    ),
    path(
        "memberships/<slug:school_uuid>/students/preferred-instructors/<uuid:instructor_uuid>/queue/",
        SchoolPreferredInstructorQueueView.as_view(),
        name="school-student-preferred-instructor-queue",
    ),
    path(
        "memberships/<slug:school_uuid>/students/<uuid:enrollment_uuid>/",
        SchoolStudentDetailView.as_view(),
        name="school-student-detail",
    ),
    path(
        "memberships/<slug:school_uuid>/students/<uuid:enrollment_uuid>/instructor/",
        SchoolStudentInstructorAssignmentView.as_view(),
        name="school-student-instructor",
    ),
    path(
        "memberships/<slug:school_uuid>/students/<uuid:enrollment_uuid>/instructor-proposals/",
        SchoolStudentInstructorProposalView.as_view(),
        name="school-student-instructor-proposal",
    ),
    path(
        "memberships/<slug:school_uuid>/students/<uuid:enrollment_uuid>/instructor-proposals/<uuid:proposal_uuid>/cancel/",
        SchoolStudentInstructorProposalCancelView.as_view(),
        name="school-student-instructor-proposal-cancel",
    ),
    path(
        "memberships/<slug:school_uuid>/students/<uuid:enrollment_uuid>/readiness/",
        SchoolStudentReadinessView.as_view(),
        name="school-student-readiness",
    ),
    # Keyed by the profile, not by a course: one profile serves the person, and
    # the school reaches it through whichever course makes it theirs (§ 8).
    path(
        "memberships/<slug:school_uuid>/candidate-profiles/<uuid:profile_uuid>/<str:action>/",
        SchoolCandidateProfileActionView.as_view(),
        name="school-candidate-profile-action",
    ),
    path(
        "memberships/<slug:school_uuid>/students/<uuid:enrollment_uuid>/theory-schedule/",
        SchoolStudentTheoryScheduleView.as_view(),
        name="school-student-theory-schedule",
    ),
    path(
        "memberships/<slug:school_uuid>/authority-reports/participants/",
        SchoolAuthorityParticipantsReportView.as_view(),
        name="school-authority-report-participants",
    ),
    path(
        "memberships/<slug:school_uuid>/authority-reports/annual/",
        SchoolAuthorityAnnualReportView.as_view(),
        name="school-authority-report-annual",
    ),
    path(
        "memberships/<slug:school_uuid>/students/<uuid:enrollment_uuid>/contract/",
        SchoolStudentContractView.as_view(),
        name="school-student-contract",
    ),
    path(
        "memberships/<slug:school_uuid>/students/<uuid:enrollment_uuid>/theory-practice/",
        SchoolStudentTheoryPracticeView.as_view(),
        name="school-student-theory-practice",
    ),
    path(
        "memberships/<slug:school_uuid>/students/<uuid:enrollment_uuid>/document-history/",
        SchoolStudentDocumentHistoryView.as_view(),
        name="school-student-document-history",
    ),
    path(
        "memberships/<slug:school_uuid>/students/<uuid:enrollment_uuid>/completion-package/",
        SchoolStudentCompletionPackageView.as_view(),
        name="school-student-completion-package",
    ),
    path(
        "memberships/<slug:school_uuid>/documents/bulk-export/",
        SchoolDocumentBulkExportView.as_view(),
        name="school-document-bulk-export",
    ),
    path(
        "memberships/<slug:school_uuid>/documents/bulk-export/download/",
        SchoolDocumentBulkDownloadView.as_view(),
        name="school-document-bulk-download",
    ),
    path(
        "memberships/<slug:school_uuid>/students/<uuid:enrollment_uuid>/installments/",
        SchoolStudentInstallmentsView.as_view(),
        name="school-student-installments",
    ),
    path(
        "memberships/<slug:school_uuid>/students/<uuid:enrollment_uuid>/practice-hours/",
        SchoolStudentPracticeHoursView.as_view(),
        name="school-student-practice-hours",
    ),
    path(
        "memberships/<slug:school_uuid>/students/<uuid:enrollment_uuid>"
        "/installments/<uuid:installment_uuid>/",
        SchoolStudentInstallmentDetailView.as_view(),
        name="school-student-installment-detail",
    ),
    path(
        "memberships/<slug:school_uuid>/students/<uuid:enrollment_uuid>"
        "/installments/<uuid:installment_uuid>/payment/",
        SchoolStudentInstallmentPaymentView.as_view(),
        name="school-student-installment-payment",
    ),
    path(
        "memberships/<slug:school_uuid>/students/<uuid:enrollment_uuid>/closure/",
        SchoolStudentCourseClosureView.as_view(),
        name="school-student-course-closure",
    ),
    path(
        "memberships/<slug:school_uuid>/students/<uuid:enrollment_uuid>/completion-certificate/",
        SchoolStudentCompletionCertificateView.as_view(),
        name="school-student-completion-certificate",
    ),
    path(
        "memberships/<slug:school_uuid>/students/<uuid:enrollment_uuid>/completion-certificate/document/",
        SchoolStudentCompletionCertificateDocumentView.as_view(),
        name="school-student-completion-certificate-document",
    ),
]
