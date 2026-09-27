"""School panel administration and overview routes."""

from django.urls import path

from ..api.analytics import (
    SchoolAnalyticsView,
    SchoolCapacityPlanView,
    SchoolDocumentationReportView,
    SchoolFleetReportView,
    SchoolFunnelView,
    SchoolReceivablesAgingView,
    SchoolReviewQualityView,
    SchoolServiceSlaView,
    SchoolStudentPipelineView,
    SchoolTrainingFunnelView,
)
from ..api.instructor_settlements import SchoolInstructorSettlementsView
from ..api.message_templates import SchoolMessageTemplateView
from ..api.office_tasks import (
    SchoolOfficeTaskDetailView,
    SchoolOfficeTaskListView,
)
from ..api.student_leads import (
    SchoolStudentLeadDetailView,
    SchoolStudentLeadListView,
)
from ..api.theory import (
    SchoolTheorySessionDetailView,
    SchoolTheorySessionInstructorOptionsView,
    SchoolTheorySessionListView,
)
from ..api.training_register import SchoolTrainingRegisterView

urlpatterns = [
    path(
        "memberships/<slug:school_uuid>/analytics/documentation/",
        SchoolDocumentationReportView.as_view(),
        name="school-analytics-documentation",
    ),
    path(
        "memberships/<slug:school_uuid>/analytics/fleet/",
        SchoolFleetReportView.as_view(),
        name="school-analytics-fleet",
    ),
    path(
        "memberships/<slug:school_uuid>/analytics/review-quality/",
        SchoolReviewQualityView.as_view(),
        name="school-analytics-review-quality",
    ),
    path(
        "memberships/<slug:school_uuid>/analytics/capacity-plan/",
        SchoolCapacityPlanView.as_view(),
        name="school-analytics-capacity-plan",
    ),
    path(
        "memberships/<slug:school_uuid>/analytics/receivables-aging/",
        SchoolReceivablesAgingView.as_view(),
        name="school-analytics-receivables-aging",
    ),
    path(
        "memberships/<slug:school_uuid>/analytics/service-sla/",
        SchoolServiceSlaView.as_view(),
        name="school-analytics-service-sla",
    ),
    path(
        "memberships/<slug:school_uuid>/analytics/student-pipeline/",
        SchoolStudentPipelineView.as_view(),
        name="school-analytics-student-pipeline",
    ),
    path(
        "memberships/<slug:school_uuid>/analytics/training-funnel/",
        SchoolTrainingFunnelView.as_view(),
        name="school-analytics-training-funnel",
    ),
    path(
        "memberships/<slug:school_uuid>/analytics/funnel/",
        SchoolFunnelView.as_view(),
        name="school-analytics-funnel",
    ),
    path(
        "memberships/<slug:school_uuid>/analytics/",
        SchoolAnalyticsView.as_view(),
        name="school-analytics",
    ),
    path(
        "memberships/<slug:school_uuid>/message-templates/",
        SchoolMessageTemplateView.as_view(),
        name="school-message-templates",
    ),
    path(
        "memberships/<slug:school_uuid>/office-tasks/",
        SchoolOfficeTaskListView.as_view(),
        name="school-office-task-list",
    ),
    path(
        "memberships/<slug:school_uuid>/office-tasks/<uuid:task_uuid>/",
        SchoolOfficeTaskDetailView.as_view(),
        name="school-office-task-detail",
    ),
    path(
        "memberships/<slug:school_uuid>/student-leads/",
        SchoolStudentLeadListView.as_view(),
        name="school-student-lead-list",
    ),
    path(
        "memberships/<slug:school_uuid>/student-leads/<uuid:lead_uuid>/",
        SchoolStudentLeadDetailView.as_view(),
        name="school-student-lead-detail",
    ),
    path(
        "memberships/<slug:school_uuid>/instructor-settlements/",
        SchoolInstructorSettlementsView.as_view(),
        name="school-instructor-settlements",
    ),
    path(
        "memberships/<slug:school_uuid>/training-register/",
        SchoolTrainingRegisterView.as_view(),
        name="school-training-register",
    ),
    path(
        "memberships/<slug:school_uuid>/theory-sessions/",
        SchoolTheorySessionListView.as_view(),
        name="school-theory-session-list",
    ),
    path(
        "memberships/<slug:school_uuid>/theory-sessions/instructors/",
        SchoolTheorySessionInstructorOptionsView.as_view(),
        name="school-theory-session-instructor-options",
    ),
    path(
        "memberships/<slug:school_uuid>/theory-sessions/<uuid:session_uuid>/",
        SchoolTheorySessionDetailView.as_view(),
        name="school-theory-session-detail",
    ),
]
