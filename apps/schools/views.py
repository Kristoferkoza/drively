from django.shortcuts import get_object_or_404
from rest_framework import generics
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.users.models import UserNotificationPreferences

from .models import CourseEnrollment, CourseEnrollmentStatus, SchoolStaffMembership
from .serializers import (
    CourseEnrollmentSerializer,
    DashboardNavStateSerializer,
    InstructorAffiliationSerializer,
    SchoolMembershipDetailSerializer,
    SchoolMembershipSerializer,
    UserConnectionsSerializer,
)


def get_user_learning_hidden(user) -> bool:
    preferences, _ = UserNotificationPreferences.objects.get_or_create(user=user)
    return not preferences.show_learning_section


def get_active_staff_memberships(user):
    return (
        SchoolStaffMembership.objects.filter(user=user, is_active=True, school__is_active=True)
        .select_related("school")
        .order_by("school__name", "school__city")
    )


def get_user_course_enrollments(user):
    return (
        CourseEnrollment.objects.filter(user=user)
        .select_related("school")
        .order_by("status", "-started_at", "-created_at")
    )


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
                "unreadNotificationsCount": 0,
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


class UserConnectionsView(APIView):
    def get(self, request):
        enrollments = list(get_user_course_enrollments(request.user))
        affiliations = list(get_active_staff_memberships(request.user))

        serializer = UserConnectionsSerializer(
            {
                "studentCourses": enrollments,
                "instructorAffiliations": affiliations,
            }
        )
        return Response(serializer.data)


class MyCourseEnrollmentListView(generics.ListAPIView):
    serializer_class = CourseEnrollmentSerializer

    def get_queryset(self):
        return get_user_course_enrollments(self.request.user)
