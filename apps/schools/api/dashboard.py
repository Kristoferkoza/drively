from django.shortcuts import get_object_or_404
from rest_framework import generics
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.users.models import UserNotification

from ..models import CourseEnrollment, CourseEnrollmentStatus
from ..selectors.common import get_active_staff_memberships, get_user_learning_hidden
from ..selectors.dashboard import build_school_dashboard_payload
from ..serializers.dashboard import SchoolDashboardSerializer
from ..serializers.membership import (
    DashboardNavStateSerializer,
    SchoolMembershipDetailSerializer,
    SchoolMembershipSerializer,
)
from ..services.lessons import can_complete_driving_lesson


class DashboardNavStateView(APIView):
    def get(self, request):
        schools = list(get_active_staff_memberships(request.user))
        has_enrollments = CourseEnrollment.objects.filter(
            user=request.user,
            status__in=[
                CourseEnrollmentStatus.ACTIVE,
                CourseEnrollmentStatus.SUSPENDED,
            ],
        ).exists()

        serializer = DashboardNavStateSerializer(
            {
                "hideLearningSection": get_user_learning_hidden(request.user),
                "unreadNotificationsCount": UserNotification.objects.filter(
                    user=request.user,
                    read_at__isnull=True,
                ).count(),
                "schools": schools,
                "hasEnrollments": has_enrollments,
            }
        )
        return Response(serializer.data)


class SchoolMembershipListView(generics.ListAPIView):
    serializer_class = SchoolMembershipSerializer

    def get_queryset(self):
        return get_active_staff_memberships(self.request.user)


class SchoolMembershipDetailView(generics.RetrieveAPIView):
    serializer_class = SchoolMembershipDetailSerializer
    lookup_url_kwarg = "school_uuid"

    def get_object(self):
        return get_object_or_404(
            get_active_staff_memberships(self.request.user),
            school__uuid=self.kwargs[self.lookup_url_kwarg],
        )


class SchoolDashboardView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_object_or_404(
            get_active_staff_memberships(request.user),
            school__uuid=school_uuid,
        )
        serializer = SchoolDashboardSerializer(
            build_school_dashboard_payload(membership),
            context={
                "can_complete_lesson": lambda lesson: can_complete_driving_lesson(
                    membership,
                    lesson,
                ),
            },
        )
        return Response(serializer.data)
