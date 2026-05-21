from django.db import transaction
from django.db.models import Min, Prefetch, Q
from django.shortcuts import get_object_or_404
from rest_framework import generics, status
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.users.models import UserNotificationPreferences

from .constants import EMPTY_WORK_PERMISSIONS, INSTRUCTOR_WORK_PERMISSIONS
from .models import (
    CourseEnrollment,
    CourseEnrollmentStatus,
    DrivingSchool,
    SchoolCourseOffer,
    SchoolStaffJoinRequest,
    SchoolStaffJoinRequestStatus,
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
    SchoolStaffJoinRequestCreateSerializer,
    SchoolStaffJoinRequestSerializer,
    SchoolStaffListResponseSerializer,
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


def get_staff_membership_with_permissions(
    user,
    school_uuid,
    permission_keys,
    error_message,
):
    membership = get_object_or_404(
        get_active_staff_memberships(user),
        school__uuid=school_uuid,
    )

    permissions = membership.permissions or {}
    if not any(permissions.get(permission_key) for permission_key in permission_keys):
        raise PermissionDenied(error_message)

    return membership


def get_staff_list_membership(user, school_uuid):
    return get_staff_membership_with_permissions(
        user,
        school_uuid,
        ("canViewStaff", "canManageStaff", "canManageStaffPermissions"),
        "Nie masz uprawnień do przeglądania listy pracowników.",
    )


def get_staff_join_request_management_membership(user, school_uuid):
    return get_staff_membership_with_permissions(
        user,
        school_uuid,
        ("canManageStaff", "canManageStaffPermissions"),
        "Nie masz uprawnień do zarządzania zgłoszeniami pracowników.",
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


STAFF_ROLE_FILTERS = {
    "instructor": Q(position__icontains="instruktor"),
    "office": Q(position__icontains="biuro"),
    "admin": Q(position__icontains="admin"),
    "owner": Q(position__icontains="właściciel") | Q(position__icontains="owner"),
    "manager": Q(position__icontains="manager") | Q(position__icontains="menedżer"),
}


def get_positive_int_query_param(request, name, default):
    try:
        value = int(request.query_params.get(name, default))
    except (TypeError, ValueError):
        return default

    return max(value, 0)


def get_staff_member_status(value):
    if value in {"active", "ACTIVE"}:
        return True
    if value in {"inactive", "blocked", "INACTIVE", "BLOCKED"}:
        return False
    return None


def has_full_staff_access(permissions):
    normalized_permissions = {**EMPTY_WORK_PERMISSIONS, **(permissions or {})}
    return all(bool(value) for value in normalized_permissions.values())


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


class SchoolStaffListView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_staff_list_membership(request.user, school_uuid)
        staff_memberships = (
            SchoolStaffMembership.objects.filter(school=membership.school)
            .select_related("user", "school")
            .order_by("user__last_name", "user__first_name", "user__email")
        )

        search = (
            request.query_params.get("search")
            or request.query_params.get("szukaj")
            or ""
        ).strip()
        if search:
            staff_memberships = staff_memberships.filter(
                Q(user__first_name__icontains=search)
                | Q(user__last_name__icontains=search)
                | Q(user__email__icontains=search)
            )

        role = request.query_params.get("role") or request.query_params.get("rola")
        role_filter = STAFF_ROLE_FILTERS.get(role or "")
        if role_filter is not None:
            staff_memberships = staff_memberships.filter(role_filter)

        staff_status = get_staff_member_status(
            request.query_params.get("status") or ""
        )
        if staff_status is not None:
            staff_memberships = staff_memberships.filter(is_active=staff_status)

        access = request.query_params.get("access") or request.query_params.get("dostep")
        if access in {"full", "limited"}:
            memberships = list(staff_memberships)
            memberships = [
                item
                for item in memberships
                if has_full_staff_access(item.permissions or {}) == (access == "full")
            ]
            total_count = len(memberships)
            sort_by = request.query_params.get("sortBy") or request.query_params.get(
                "sortowanie"
            )
            if sort_by == "name-desc":
                memberships.reverse()
            elif sort_by == "newest":
                memberships.sort(key=lambda item: item.created_at, reverse=True)
            elif sort_by == "role":
                memberships.sort(key=lambda item: item.position.lower())

            offset = get_positive_int_query_param(request, "offset", 0)
            limit = get_positive_int_query_param(request, "limit", 10)
            items = memberships[offset : offset + limit]
        else:
            sort_by = request.query_params.get("sortBy") or request.query_params.get(
                "sortowanie"
            )
            if sort_by == "name-desc":
                staff_memberships = staff_memberships.order_by(
                    "-user__last_name",
                    "-user__first_name",
                    "-user__email",
                )
            elif sort_by == "newest":
                staff_memberships = staff_memberships.order_by("-created_at")
            elif sort_by == "role":
                staff_memberships = staff_memberships.order_by(
                    "position",
                    "user__last_name",
                    "user__first_name",
                    "user__email",
                )

            total_count = staff_memberships.count()
            offset = get_positive_int_query_param(request, "offset", 0)
            limit = get_positive_int_query_param(request, "limit", 10)
            items = list(staff_memberships[offset : offset + limit])

        permissions = membership.permissions or {}
        can_manage_staff = permissions.get("canManageStaff") or permissions.get(
            "canManageStaffPermissions"
        )
        pending_requests_count = (
            SchoolStaffJoinRequest.objects.filter(
                school=membership.school,
                status=SchoolStaffJoinRequestStatus.PENDING,
            ).count()
            if can_manage_staff
            else 0
        )

        serializer = SchoolStaffListResponseSerializer(
            {
                "items": items,
                "totalCount": total_count,
                "pendingRequestsCount": pending_requests_count,
            }
        )
        return Response(serializer.data)


class SchoolStaffJoinRequestCreateView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request):
        serializer = SchoolStaffJoinRequestCreateSerializer(
            data=request.data,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)
        join_request = serializer.save()
        response_status = (
            status.HTTP_201_CREATED
            if getattr(serializer, "request_created", True)
            else status.HTTP_200_OK
        )
        return Response(
            serializer.to_representation(join_request),
            status=response_status,
        )


class SchoolStaffJoinRequestListView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_staff_join_request_management_membership(
            request.user,
            school_uuid,
        )
        join_requests = (
            SchoolStaffJoinRequest.objects.filter(
                school=membership.school,
                status=SchoolStaffJoinRequestStatus.PENDING,
            )
            .select_related("user")
            .order_by("-requested_at")
        )
        serializer = SchoolStaffJoinRequestSerializer(join_requests, many=True)
        return Response(serializer.data)


class SchoolStaffJoinRequestApproveView(APIView):
    permission_classes = (IsAuthenticated,)

    @transaction.atomic
    def post(self, request, school_uuid, request_uuid):
        membership = get_staff_join_request_management_membership(
            request.user,
            school_uuid,
        )
        join_request = get_object_or_404(
            SchoolStaffJoinRequest.objects.select_for_update().select_related(
                "school",
                "user",
            ),
            school=membership.school,
            uuid=request_uuid,
            status=SchoolStaffJoinRequestStatus.PENDING,
        )

        staff_membership, created = SchoolStaffMembership.objects.get_or_create(
            user=join_request.user,
            school=join_request.school,
            defaults={
                "permissions": INSTRUCTOR_WORK_PERMISSIONS,
                "is_active": True,
            },
        )
        fields_to_update = []
        if not staff_membership.is_active:
            staff_membership.is_active = True
            fields_to_update.append("is_active")
        if not staff_membership.permissions:
            staff_membership.permissions = INSTRUCTOR_WORK_PERMISSIONS
            fields_to_update.append("permissions")
        if not created and fields_to_update:
            staff_membership.save(update_fields=fields_to_update)

        join_request.approve(request.user)
        serializer = SchoolStaffJoinRequestSerializer(join_request)
        return Response(serializer.data)


class SchoolStaffJoinRequestRejectView(APIView):
    permission_classes = (IsAuthenticated,)

    @transaction.atomic
    def post(self, request, school_uuid, request_uuid):
        membership = get_staff_join_request_management_membership(
            request.user,
            school_uuid,
        )
        join_request = get_object_or_404(
            SchoolStaffJoinRequest.objects.select_for_update().select_related("user"),
            school=membership.school,
            uuid=request_uuid,
            status=SchoolStaffJoinRequestStatus.PENDING,
        )

        join_request.reject(request.user)
        serializer = SchoolStaffJoinRequestSerializer(join_request)
        return Response(serializer.data)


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
