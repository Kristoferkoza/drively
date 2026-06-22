from datetime import timedelta

from django.db import transaction
from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.exceptions import ValidationError
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.common.pagination import get_limit_query_param, get_offset_query_param

from ..models import DrivingLesson
from ..permissions import has_school_permission
from ..selectors.lessons import apply_school_lesson_filters, get_driving_lesson_queryset
from ..serializers.lessons import (
    DrivingLessonCancelSerializer,
    DrivingLessonCompleteSerializer,
    DrivingLessonNoShowSerializer,
    DrivingLessonSerializer,
    DrivingLessonWriteSerializer,
    MyCourseLessonProposalResponseSerializer,
    MyCourseLessonReservationSerializer,
    MyCourseLessonSlotQuerySerializer,
    MyCourseLessonSlotResponseSerializer,
    SchoolDrivingLessonListResponseSerializer,
)
from ..services.lesson_mutations import (
    cancel_school_driving_lesson,
    complete_school_driving_lesson,
    create_school_driving_lesson,
    mark_school_driving_lesson_no_show,
    reschedule_school_driving_lesson,
)
from ..services.lesson_options import build_school_driving_lesson_options
from ..services.lesson_slots import build_student_course_lesson_slot_days
from ..services.lessons import (
    build_lesson_serializer_context,
    calculate_practice_units_from_time_range,
    expire_unconfirmed_lesson_proposals,
    get_bookable_course_practice_units,
    get_student_response_lesson_statuses,
    respond_to_lesson_proposal,
)
from ..services.student_lesson_booking import (
    get_course_assigned_instructor,
    get_course_category,
    get_user_active_course_or_404,
    reserve_student_course_lesson,
)
from .memberships import (
    get_school_lesson_management_membership,
    get_school_lesson_membership,
)


class MyUpcomingDrivingLessonListView(generics.ListAPIView):
    permission_classes = (IsAuthenticated,)
    serializer_class = DrivingLessonSerializer

    def get_queryset(self):
        expire_unconfirmed_lesson_proposals()
        limit = get_limit_query_param(self.request)
        return (
            get_driving_lesson_queryset()
            .filter(
                Q(enrollment__user=self.request.user)
                | Q(driving_hour_balance__user=self.request.user),
                status__in=get_student_response_lesson_statuses(),
                ends_at__gte=timezone.now(),
            )
            .order_by("starts_at")[:limit]
        )


class MyCourseLessonAvailableSlotListView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, course_uuid):
        enrollment = get_user_active_course_or_404(request.user, course_uuid)
        instructor = get_course_assigned_instructor(enrollment)
        category = get_course_category(enrollment)
        if not has_school_permission(instructor, "canTeachLessons"):
            raise ValidationError("Przypisany pracownik nie ma uprawnień instruktora.")
        if enrollment.category not in instructor.categories:
            raise ValidationError(
                "Przypisany instruktor nie prowadzi lekcji w kategorii tego kursu."
            )

        serializer = MyCourseLessonSlotQuerySerializer(data=request.query_params)
        serializer.is_valid(raise_exception=True)
        query = serializer.validated_data
        duration_units = calculate_practice_units_from_time_range(
            timezone.now(),
            timezone.now() + timedelta(minutes=query["durationMinutes"]),
        )
        bookable_units = get_bookable_course_practice_units(enrollment)
        days = []
        if duration_units <= bookable_units:
            days = build_student_course_lesson_slot_days(
                school=enrollment.school,
                instructor=instructor,
                category=category,
                student_user=request.user,
                date_from=query["dateFrom"],
                date_to=query["dateTo"],
                duration_minutes=query["durationMinutes"],
                step_minutes=query["stepMinutes"],
            )

        response_serializer = MyCourseLessonSlotResponseSerializer(
            {
                "courseUuid": enrollment.uuid,
                "instructorUuid": instructor.user.uuid,
                "category": enrollment.category,
                "dateFrom": query["dateFrom"],
                "dateTo": query["dateTo"],
                "durationMinutes": query["durationMinutes"],
                "stepMinutes": query["stepMinutes"],
                "durationPracticeUnits": duration_units,
                "bookablePracticeUnits": bookable_units,
                "days": days,
            }
        )
        return Response(response_serializer.data)


class MyCourseLessonReservationView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request, course_uuid):
        serializer = MyCourseLessonReservationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        lesson = reserve_student_course_lesson(
            student_user=request.user,
            course_uuid=course_uuid,
            data=serializer.validated_data,
        )
        response_serializer = DrivingLessonSerializer(
            lesson,
            context={"request": request},
        )
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)


class MyCourseLessonProposalResponseView(APIView):
    permission_classes = (IsAuthenticated,)

    def patch(self, request, course_uuid, lesson_uuid):
        expire_unconfirmed_lesson_proposals()

        serializer = MyCourseLessonProposalResponseSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        with transaction.atomic():
            enrollment = get_user_active_course_or_404(
                request.user,
                course_uuid,
                for_update=True,
            )
            lesson = get_object_or_404(
                get_driving_lesson_queryset().select_for_update(of=("self",)),
                uuid=lesson_uuid,
                enrollment=enrollment,
                school=enrollment.school,
            )
            respond_to_lesson_proposal(
                lesson,
                accepted=serializer.validated_data["accepted"],
                responded_by=request.user,
            )

        response_serializer = DrivingLessonSerializer(
            lesson,
            context={"request": request},
        )
        return Response(response_serializer.data)


class SchoolDrivingLessonOptionsView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        membership = get_school_lesson_management_membership(request.user, school_uuid)
        category = request.query_params.get("category") or request.query_params.get(
            "kategoria"
        )
        return Response(
            build_school_driving_lesson_options(
                membership.school,
                category=category,
            )
        )


class SchoolDrivingLessonListView(APIView):
    permission_classes = (IsAuthenticated,)

    def get(self, request, school_uuid):
        expire_unconfirmed_lesson_proposals()
        membership = get_school_lesson_membership(request.user, school_uuid)
        queryset = (
            get_driving_lesson_queryset()
            .filter(school=membership.school)
            .order_by("starts_at", "id")
        )
        queryset = apply_school_lesson_filters(queryset, request)

        total_count = queryset.count()
        offset = get_offset_query_param(request)
        limit = get_limit_query_param(request)
        lessons = list(queryset[offset : offset + limit])

        serializer = SchoolDrivingLessonListResponseSerializer(
            {
                "items": lessons,
                "totalCount": total_count,
            },
            context=build_lesson_serializer_context(membership),
        )
        return Response(serializer.data)

    def post(self, request, school_uuid):
        membership = get_school_lesson_management_membership(request.user, school_uuid)
        serializer = DrivingLessonWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        lesson = create_school_driving_lesson(
            membership=membership,
            data=serializer.validated_data,
        )
        response_serializer = DrivingLessonSerializer(
            lesson,
            context=build_lesson_serializer_context(membership),
        )
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)


class SchoolDrivingLessonDetailView(APIView):
    permission_classes = (IsAuthenticated,)

    def patch(self, request, school_uuid, lesson_uuid):
        membership = get_school_lesson_management_membership(request.user, school_uuid)
        serializer = DrivingLessonWriteSerializer(data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        lesson = reschedule_school_driving_lesson(
            membership=membership,
            lesson_uuid=lesson_uuid,
            data=serializer.validated_data,
            cancelled_by=request.user,
        )

        response_serializer = DrivingLessonSerializer(
            lesson,
            context=build_lesson_serializer_context(membership),
        )
        return Response(response_serializer.data)


class SchoolDrivingLessonCancelView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request, school_uuid, lesson_uuid):
        membership = get_school_lesson_management_membership(request.user, school_uuid)
        serializer = DrivingLessonCancelSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        lesson = cancel_school_driving_lesson(
            membership=membership,
            lesson_uuid=lesson_uuid,
            reason=serializer.validated_data["reason"],
            cancelled_by=request.user,
        )

        response_serializer = DrivingLessonSerializer(
            lesson,
            context=build_lesson_serializer_context(membership),
        )
        return Response(response_serializer.data)


class SchoolDrivingLessonCompleteView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request, school_uuid, lesson_uuid):
        membership = get_school_lesson_membership(request.user, school_uuid)
        serializer = DrivingLessonCompleteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        lesson = complete_school_driving_lesson(
            membership=membership,
            lesson_uuid=lesson_uuid,
            completed_by=request.user,
            completion_note=serializer.validated_data.get("completionNote", ""),
        )

        response_serializer = DrivingLessonSerializer(
            lesson,
            context=build_lesson_serializer_context(membership),
        )
        return Response(response_serializer.data)


class SchoolDrivingLessonNoShowView(APIView):
    permission_classes = (IsAuthenticated,)

    def post(self, request, school_uuid, lesson_uuid):
        membership = get_school_lesson_membership(request.user, school_uuid)
        serializer = DrivingLessonNoShowSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        lesson = mark_school_driving_lesson_no_show(
            membership=membership,
            lesson_uuid=lesson_uuid,
            marked_by=request.user,
            note=serializer.validated_data.get("note", ""),
        )

        response_serializer = DrivingLessonSerializer(
            lesson,
            context=build_lesson_serializer_context(membership),
        )
        return Response(response_serializer.data)
