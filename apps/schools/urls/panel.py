"""School panel administration and overview routes."""

from django.urls import path

from ..api.announcements import (
    SchoolAnnouncementDetailView,
    SchoolAnnouncementListCreateView,
)
from ..api.dashboard import (
    SchoolDashboardView,
    SchoolMembershipDetailView,
    SchoolMembershipListView,
)
from ..api.finances import (
    SchoolFinanceExportView,
    SchoolFinanceOverviewView,
    SchoolFinanceSettlementView,
)
from ..api.join_requests import (
    SchoolStaffJoinRequestApproveView,
    SchoolStaffJoinRequestListView,
    SchoolStaffJoinRequestRejectView,
)
from ..api.pricing import (
    SchoolCourseOfferDeactivateView,
    SchoolCourseOfferDetailView,
    SchoolCourseOfferListCreateView,
)
from ..api.settings import SchoolSettingsView
from ..api.staff import SchoolStaffDetailView, SchoolStaffListView
from ..api.students import (
    SchoolStudentDetailView,
    SchoolStudentListView,
    SchoolStudentReadinessView,
)
from ..api.vehicles import (
    SchoolVehicleDeactivateView,
    SchoolVehicleDetailView,
    SchoolVehicleListCreateView,
)

urlpatterns = [
    path(
        "memberships/",
        SchoolMembershipListView.as_view(),
        name="school-membership-list",
    ),
    path(
        "memberships/<uuid:school_uuid>/",
        SchoolMembershipDetailView.as_view(),
        name="school-membership-detail",
    ),
    path(
        "memberships/<uuid:school_uuid>/dashboard/",
        SchoolDashboardView.as_view(),
        name="school-dashboard",
    ),
    path(
        "memberships/<uuid:school_uuid>/settings/",
        SchoolSettingsView.as_view(),
        name="school-settings",
    ),
    path(
        "memberships/<uuid:school_uuid>/announcements/",
        SchoolAnnouncementListCreateView.as_view(),
        name="school-announcement-list-create",
    ),
    path(
        "memberships/<uuid:school_uuid>/announcements/<uuid:announcement_uuid>/",
        SchoolAnnouncementDetailView.as_view(),
        name="school-announcement-detail",
    ),
    path(
        "memberships/<uuid:school_uuid>/course-offers/",
        SchoolCourseOfferListCreateView.as_view(),
        name="school-course-offer-list-create",
    ),
    path(
        "memberships/<uuid:school_uuid>/course-offers/<uuid:offer_uuid>/",
        SchoolCourseOfferDetailView.as_view(),
        name="school-course-offer-detail",
    ),
    path(
        "memberships/<uuid:school_uuid>/course-offers/<uuid:offer_uuid>/deactivate/",
        SchoolCourseOfferDeactivateView.as_view(),
        name="school-course-offer-deactivate",
    ),
    path(
        "memberships/<uuid:school_uuid>/finances/",
        SchoolFinanceOverviewView.as_view(),
        name="school-finance-overview",
    ),
    path(
        "memberships/<uuid:school_uuid>/finances/export/",
        SchoolFinanceExportView.as_view(),
        name="school-finance-export",
    ),
    path(
        "memberships/<uuid:school_uuid>/finances/settlement/",
        SchoolFinanceSettlementView.as_view(),
        name="school-finance-settlement",
    ),
    path(
        "memberships/<uuid:school_uuid>/vehicles/",
        SchoolVehicleListCreateView.as_view(),
        name="school-vehicle-list-create",
    ),
    path(
        "memberships/<uuid:school_uuid>/vehicles/<uuid:vehicle_uuid>/",
        SchoolVehicleDetailView.as_view(),
        name="school-vehicle-detail",
    ),
    path(
        "memberships/<uuid:school_uuid>/vehicles/<uuid:vehicle_uuid>/deactivate/",
        SchoolVehicleDeactivateView.as_view(),
        name="school-vehicle-deactivate",
    ),
    path(
        "memberships/<uuid:school_uuid>/staff/",
        SchoolStaffListView.as_view(),
        name="school-staff-list",
    ),
    path(
        "memberships/<uuid:school_uuid>/staff/<uuid:staff_uuid>/",
        SchoolStaffDetailView.as_view(),
        name="school-staff-detail",
    ),
    path(
        "memberships/<uuid:school_uuid>/students/",
        SchoolStudentListView.as_view(),
        name="school-student-list",
    ),
    path(
        "memberships/<uuid:school_uuid>/students/<uuid:enrollment_uuid>/",
        SchoolStudentDetailView.as_view(),
        name="school-student-detail",
    ),
    path(
        "memberships/<uuid:school_uuid>/students/<uuid:enrollment_uuid>/readiness/",
        SchoolStudentReadinessView.as_view(),
        name="school-student-readiness",
    ),
    path(
        "memberships/<uuid:school_uuid>/join-requests/",
        SchoolStaffJoinRequestListView.as_view(),
        name="school-staff-join-request-list",
    ),
    path(
        "memberships/<uuid:school_uuid>/join-requests/<uuid:request_uuid>/approve/",
        SchoolStaffJoinRequestApproveView.as_view(),
        name="school-staff-join-request-approve",
    ),
    path(
        "memberships/<uuid:school_uuid>/join-requests/<uuid:request_uuid>/reject/",
        SchoolStaffJoinRequestRejectView.as_view(),
        name="school-staff-join-request-reject",
    ),
]
