from django.db.models import Min, Prefetch, Q
from django.shortcuts import get_object_or_404
from rest_framework import generics, status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.users.models import UserNotificationPreferences

from .models import (
    CourseEnrollment,
    CourseEnrollmentStatus,
    DrivingSchool,
    SchoolCourseOffer,
    SchoolStaffMembership,
)
from .serializers import (
    CourseEnrollmentCreateSerializer,
    CourseEnrollmentSerializer,
    DashboardNavStateSerializer,
    DrivingSchoolSearchResponseSerializer,
    PublicCourseOfferDetailSerializer,
    PublicDrivingSchoolDetailSerializer,
    SchoolMembershipDetailSerializer,
    SchoolMembershipSerializer,
    UserConnectionsSerializer,
)


def get_user_learning_hidden(user) -> bool:
    preferences, _ = UserNotificationPreferences.objects.get_or_create(user=user)
    return not preferences.show_learning_section


def get_active_staff_memberships(user):
    return (
        SchoolStaffMembership.objects.filter(
            user=user, is_active=True, school__is_active=True
        )
        .select_related("school")
        .order_by("school__name", "school__city")
    )


def get_user_course_enrollments(user):
    return (
        CourseEnrollment.objects.filter(user=user)
        .select_related("school")
        .order_by("status", "-started_at", "-created_at")
    )


def active_course_offers():
    return SchoolCourseOffer.objects.filter(
        is_active=True,
        accepts_enrollments=True,
        category__is_active=True,
        school__is_active=True,
    ).select_related("category", "school")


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


class PublicDrivingSchoolSearchView(APIView):
    permission_classes = (AllowAny,)

    def get(self, request):
        category = request.query_params.get("category") or request.query_params.get(
            "kategoria"
        )
        query = (
            request.query_params.get("query")
            or request.query_params.get("q")
            or request.query_params.get("nazwa")
        )
        city = request.query_params.get("city") or request.query_params.get("miasto")
        sort = (
            request.query_params.get("sort")
            or request.query_params.get("sortowanie")
            or "rating"
        )

        offers_queryset = active_course_offers()
        if category:
            offers_queryset = offers_queryset.filter(category__code=category)

        schools = DrivingSchool.objects.filter(
            is_active=True,
            course_offers__in=offers_queryset,
        ).distinct()

        if query:
            schools = schools.filter(
                Q(name__icontains=query)
                | Q(description__icontains=query)
                | Q(city__icontains=query)
                | Q(street__icontains=query)
            )

        if city:
            schools = schools.filter(city__icontains=city)

        schools = schools.prefetch_related(
            Prefetch(
                "course_offers",
                queryset=offers_queryset.order_by(
                    "category__display_order", "base_price"
                ),
                to_attr="prefetched_active_offers",
            )
        )

        if sort == "price":
            schools = schools.annotate(
                min_price=Min("course_offers__base_price")
            ).order_by("min_price", "name")
        elif sort == "pass_rate":
            schools = schools.order_by("-pass_rate", "name")
        else:
            schools = schools.order_by("-rating", "name")

        items = list(schools)
        serializer = DrivingSchoolSearchResponseSerializer(
            {
                "items": items,
                "totalCount": len(items),
            }
        )
        return Response(serializer.data)


class CourseOfferEnrollmentCreateView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request, course_uuid):
        offer = get_object_or_404(active_course_offers(), uuid=course_uuid)
        serializer = CourseEnrollmentCreateSerializer(
            data=request.data,
            context={
                "request": request,
                "offer": offer,
            },
        )
        serializer.is_valid(raise_exception=True)
        enrollment = serializer.save()
        return Response(
            serializer.to_representation(enrollment),
            status=status.HTTP_201_CREATED,
        )


class PublicDrivingSchoolDetailView(generics.RetrieveAPIView):
    permission_classes = (AllowAny,)
    serializer_class = PublicDrivingSchoolDetailSerializer
    lookup_field = "uuid"
    lookup_url_kwarg = "school_uuid"

    def get_queryset(self):
        return DrivingSchool.objects.filter(is_active=True).prefetch_related(
            "course_offers__category",
            "instructors",
            "vehicles__license_category",
            "reviews__category",
        )


class PublicCourseOfferDetailView(generics.RetrieveAPIView):
    permission_classes = (AllowAny,)
    serializer_class = PublicCourseOfferDetailSerializer
    lookup_field = "uuid"
    lookup_url_kwarg = "course_uuid"

    def get_queryset(self):
        return active_course_offers().prefetch_related(
            "extras",
            "school__instructors",
        )

    def get_serializer_context(self):
        context = super().get_serializer_context()
        context["request"] = self.request
        return context
