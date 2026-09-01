from django.utils import timezone
from drf_spectacular.utils import extend_schema
from rest_framework import generics
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.db_scope import set_current_user
from apps.theory.models import ExamSession, TheoryPracticeAnswer
from apps.users.models import UserNotification

from ..models import CourseEnrollment, CourseEnrollmentStatus
from ..selectors.common import get_active_staff_memberships, get_user_learning_hidden
from ..selectors.dashboard import build_school_dashboard_payload
from ..selectors.work_day import work_day_for
from ..serializers.dashboard import SchoolDashboardSerializer
from ..serializers.membership import (
    DashboardNavStateSerializer,
    SchoolMembershipDetailSerializer,
    SchoolMembershipSerializer,
    WorkDayEntrySerializer,
)
from ..services.lessons import build_lesson_serializer_context
from .memberships import resolve_active_membership


@extend_schema(responses=DashboardNavStateSerializer)
class DashboardNavStateView(APIView):
    def get(self, request):
        schools = get_active_staff_memberships(request.user)
        # Asking whether this person learns anywhere is a read of their own
        # enrollments, so the request says whose paperwork it is about before
        # the policy is asked (L26-SEC-09).
        set_current_user(request.user.pk)
        has_enrollments = CourseEnrollment.objects.filter(
            user=request.user,
            status__in=[
                CourseEnrollmentStatus.ACTIVE,
                CourseEnrollmentStatus.SUSPENDED,
            ],
        ).exists()

        # Whether this person has ever opened theory at all. The home screen
        # needs it to leave the theory block out for somebody who never has,
        # rather than showing them a progress card that reads zero. A started
        # exam counts even with no answers yet: they opened theory.
        has_theory_activity = (
            TheoryPracticeAnswer.objects.filter(user=request.user).exists()
            or ExamSession.objects.filter(user=request.user).exists()
        )

        serializer = DashboardNavStateSerializer(
            {
                "hideLearningSection": get_user_learning_hidden(request.user),
                "unreadNotificationsCount": UserNotification.objects.filter(
                    user=request.user,
                    read_at__isnull=True,
                ).count(),
                "schools": schools,
                "hasEnrollments": has_enrollments,
                "hasTheoryActivity": has_theory_activity,
            }
        )
        return Response(serializer.data)


@extend_schema(responses=WorkDayEntrySerializer(many=True))
class WorkDayView(APIView):
    """What the asker has on today, per school they work at.

    Empty for somebody who works nowhere, which is not an error: the home screen
    only calls it when the nav state already said there is a school.
    """

    def get(self, request):
        entries = work_day_for(request.user, now=timezone.localtime())

        return Response(WorkDayEntrySerializer(entries, many=True).data)


class SchoolMembershipListView(generics.ListAPIView):
    serializer_class = SchoolMembershipSerializer

    def get_queryset(self):
        return get_active_staff_memberships(self.request.user)


class SchoolMembershipDetailView(generics.RetrieveAPIView):
    serializer_class = SchoolMembershipDetailSerializer
    lookup_url_kwarg = "school_uuid"

    def get_object(self):
        return resolve_active_membership(
            self.request.user,
            self.kwargs[self.lookup_url_kwarg],
        )


@extend_schema(responses=SchoolDashboardSerializer)
class SchoolDashboardView(APIView):

    def get(self, request, school_uuid):
        membership = resolve_active_membership(request.user, school_uuid)
        serializer = SchoolDashboardSerializer(
            build_school_dashboard_payload(membership),
            context=build_lesson_serializer_context(membership),
        )
        return Response(serializer.data)
