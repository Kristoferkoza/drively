from django.shortcuts import get_object_or_404
from drf_spectacular.utils import extend_schema, extend_schema_view
from rest_framework import status
from rest_framework.exceptions import PermissionDenied, ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView

from ..models import SchoolStaffMembership, SchoolStaffMembershipStatus
from ..permissions import has_any_school_permission
from ..selectors.object_scope import instructor_within_branch_scope
from ..serializers.calendar import (
    SchoolCalendarBookableSlotCreateResponseSerializer,
    SchoolCalendarBookableSlotCreateSerializer,
    SchoolCalendarBookableSlotGenerationCommitRequestSerializer,
    SchoolCalendarBookableSlotGenerationCommitResponseSerializer,
    SchoolCalendarBookableSlotGenerationPreviewRequestSerializer,
    SchoolCalendarBookableSlotGenerationPreviewResponseSerializer,
    SchoolCalendarBookableSlotRescheduleSerializer,
    SchoolCalendarBookableSlotSerializer,
    SchoolCalendarInstructorPreferencesRequestSerializer,
    SchoolCalendarInstructorPreferencesResponseSerializer,
    SchoolCalendarRangeQuerySerializer,
    SchoolCalendarRangeResponseSerializer,
)
from ..services.bookable_slot_generation import (
    generate_instructor_bookable_slot_preview,
)
from ..services.bookable_slots import (
    commit_generated_bookable_lesson_slots,
    create_bookable_lesson_slots,
    hide_bookable_lesson_slot,
    reschedule_bookable_lesson_slot,
)
from ..services.calendar import (
    build_school_calendar_range,
    get_calendar_teaching_instructors,
    resolve_default_calendar_instructor,
)
from ..services.lessons import expire_unconfirmed_lesson_proposals
from .memberships import get_school_calendar_membership

# Trimmed to the two keys that pass today's whole conjunction. The other two
# (`canManageAvailability`, `canViewStaff`) cleared this list but were cut off
# by the `not is_office` clause in `instructor_within_branch_scope`. That clause
# goes away with the inferred roles, and without this trim either key would
# become a way into every instructor's calendar, which carries student names and
# pickup addresses.
CALENDAR_ALL_INSTRUCTORS_PERMISSION_KEYS = (
    "canManageLessons",
    "canManageStaff",
)

CALENDAR_INSTRUCTOR_PREFERENCES_MANAGE_PERMISSION_KEYS = (
    "canManageAvailability",
    "canManageStaff",
)


def resolve_calendar_teaching_instructor(
    membership,
    instructor_uuid=None,
    permission_message="Możesz zarządzać tylko swoim kalendarzem instruktora.",
):
    can_view_all = has_any_school_permission(
        membership,
        CALENDAR_ALL_INSTRUCTORS_PERMISSION_KEYS,
    )
    if instructor_uuid:
        instructor = get_object_or_404(
            SchoolStaffMembership.objects.select_related("user"),
            school=membership.school,
            user__uuid=instructor_uuid,
            status=SchoolStaffMembershipStatus.ACTIVE,
        )
        if not instructor.permissions.get("canTeachLessons"):
            raise ValidationError("Wybrany pracownik nie prowadzi jazd w tej szkole.")
        if instructor.id != membership.id and (
            not can_view_all or not instructor_within_branch_scope(membership, instructor)
        ):
            raise PermissionDenied(permission_message)
        return instructor

    if membership.permissions.get("canTeachLessons"):
        return membership

    raise ValidationError({"instructorUuid": "Wybierz instruktora do wygenerowania slotów."})


def _build_instructor_preferences_payload(instructor):
    return {
        "instructorUuid": instructor.user.uuid,
        "preferredLessonDurationMinutes": (instructor.preferred_lesson_duration_minutes),
    }


def resolve_calendar_instructor_preferences_target(
    membership,
    instructor_uuid=None,
    *,
    for_update=False,
):
    if instructor_uuid:
        instructor = get_object_or_404(
            SchoolStaffMembership.objects.select_related("user"),
            school=membership.school,
            user__uuid=instructor_uuid,
            status=SchoolStaffMembershipStatus.ACTIVE,
        )
        if not instructor.permissions.get("canTeachLessons"):
            raise ValidationError("Wybrany pracownik nie prowadzi jazd w tej szkole.")
        if instructor.id == membership.id:
            return instructor

        allowed_permission_keys = (
            CALENDAR_INSTRUCTOR_PREFERENCES_MANAGE_PERMISSION_KEYS
            if for_update
            else CALENDAR_ALL_INSTRUCTORS_PERMISSION_KEYS
        )
        if not has_any_school_permission(
            membership, allowed_permission_keys
        ) or not instructor_within_branch_scope(membership, instructor):
            action = "zmieniać" if for_update else "przeglądać"
            raise PermissionDenied(f"Możesz {action} tylko własne preferencje generatora slotów.")
        return instructor

    if membership.permissions.get("canTeachLessons"):
        return membership

    raise ValidationError({"instructorUuid": "Wybierz instruktora do ustawienia preferencji."})


@extend_schema(responses=SchoolCalendarRangeResponseSerializer)
class SchoolCalendarRangeView(APIView):

    def get(self, request, school_uuid):
        expire_unconfirmed_lesson_proposals()
        membership = get_school_calendar_membership(request.user, school_uuid)
        query_serializer = SchoolCalendarRangeQuerySerializer(
            data=request.query_params,
        )
        query_serializer.is_valid(raise_exception=True)
        query = query_serializer.validated_data

        selector_instructors, event_instructors = self._resolve_instructors(
            membership, query.get("instructorUuid")
        )
        payload = build_school_calendar_range(
            membership.school,
            membership,
            query["dateFrom"],
            query["dateTo"],
            selector_instructors,
            event_instructors=event_instructors,
        )
        response_serializer = SchoolCalendarRangeResponseSerializer(payload)
        return Response(response_serializer.data)

    def _resolve_instructors(self, membership, instructor_uuid):
        # Returns (selector_instructors, event_instructors). They only differ on
        # the first calendar load: when a viewer who may see everyone opens the
        # calendar without picking an instructor, the picker still lists the full
        # teaching roster but events are scoped to a single default instructor so
        # the whole school's week is not fetched. An explicit instructorUuid keeps
        # the existing contract (both lists hold just that instructor).
        if instructor_uuid:
            event_instructor = resolve_calendar_teaching_instructor(
                membership,
                instructor_uuid,
                permission_message=("Możesz przeglądać tylko swój kalendarz instruktora."),
            )
            return [event_instructor], [event_instructor]

        can_view_all = has_any_school_permission(
            membership,
            CALENDAR_ALL_INSTRUCTORS_PERMISSION_KEYS,
        )
        if can_view_all:
            # The permission grants seeing other instructors at all; it says
            # nothing about *which* ones. An office member scoped to specific
            # branches still reaches only the roster
            # their own branch assignment overlaps (QA-SEC-002).
            selector_instructors = [
                instructor
                for instructor in get_calendar_teaching_instructors(membership.school)
                if instructor_within_branch_scope(membership, instructor)
            ]
            default_instructor = resolve_default_calendar_instructor(
                membership, selector_instructors
            )
            event_instructors = [default_instructor] if default_instructor else []
            return selector_instructors, event_instructors

        if membership.permissions.get("canTeachLessons"):
            return [membership], [membership]

        raise PermissionDenied("Wybierz instruktora, którego kalendarz chcesz wyświetlić.")


@extend_schema(
    request=SchoolCalendarBookableSlotCreateSerializer,
    responses={201: SchoolCalendarBookableSlotCreateResponseSerializer},
)
class SchoolCalendarBookableSlotListCreateView(APIView):

    def post(self, request, school_uuid):
        membership = get_school_calendar_membership(request.user, school_uuid)
        serializer = SchoolCalendarBookableSlotCreateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        instructor, slots = create_bookable_lesson_slots(
            school=membership.school,
            membership=membership,
            data=serializer.validated_data,
        )
        response_serializer = SchoolCalendarBookableSlotCreateResponseSerializer(
            {
                "instructorUuid": instructor.user.uuid,
                "createdCount": len(slots),
                "slots": slots,
            }
        )
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)


@extend_schema(
    request=SchoolCalendarBookableSlotGenerationPreviewRequestSerializer,
    responses=SchoolCalendarBookableSlotGenerationPreviewResponseSerializer,
)
class SchoolCalendarBookableSlotGenerationPreviewView(APIView):

    def post(self, request, school_uuid):
        membership = get_school_calendar_membership(request.user, school_uuid)
        serializer = SchoolCalendarBookableSlotGenerationPreviewRequestSerializer(
            data=request.data,
        )
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        instructor = resolve_calendar_teaching_instructor(
            membership,
            data.get("instructorUuid"),
        )
        payload = generate_instructor_bookable_slot_preview(
            school=membership.school,
            instructor=instructor,
            date_from=data["dateFrom"],
            date_to=data["dateTo"],
            preferred_duration_minutes=data.get(
                "preferredDurationMinutes",
                instructor.preferred_lesson_duration_minutes,
            ),
            replace_existing_free_slots=data["replaceExistingFreeSlots"],
        )
        response_serializer = SchoolCalendarBookableSlotGenerationPreviewResponseSerializer(
            payload,
        )
        return Response(response_serializer.data)


@extend_schema(
    request=SchoolCalendarBookableSlotGenerationCommitRequestSerializer,
    responses=SchoolCalendarBookableSlotGenerationCommitResponseSerializer,
)
class SchoolCalendarBookableSlotGenerationCommitView(APIView):

    def post(self, request, school_uuid):
        membership = get_school_calendar_membership(request.user, school_uuid)
        serializer = SchoolCalendarBookableSlotGenerationCommitRequestSerializer(
            data=request.data,
        )
        serializer.is_valid(raise_exception=True)
        instructor, slots, deleted_count = commit_generated_bookable_lesson_slots(
            school=membership.school,
            membership=membership,
            data=serializer.validated_data,
        )
        response_serializer = SchoolCalendarBookableSlotGenerationCommitResponseSerializer(
            {
                "instructorUuid": instructor.user.uuid,
                "createdCount": len(slots),
                "deletedCount": deleted_count,
                "slots": slots,
            }
        )
        return Response(response_serializer.data, status=status.HTTP_201_CREATED)


@extend_schema_view(
    get=extend_schema(responses=SchoolCalendarInstructorPreferencesResponseSerializer),
    patch=extend_schema(
        request=SchoolCalendarInstructorPreferencesRequestSerializer,
        responses=SchoolCalendarInstructorPreferencesResponseSerializer,
    ),
)
class SchoolCalendarInstructorPreferencesView(APIView):

    def get(self, request, school_uuid):
        membership = get_school_calendar_membership(request.user, school_uuid)
        instructor = resolve_calendar_instructor_preferences_target(
            membership,
            request.query_params.get("instructorUuid"),
        )
        response_serializer = SchoolCalendarInstructorPreferencesResponseSerializer(
            _build_instructor_preferences_payload(instructor),
        )
        return Response(response_serializer.data)

    def patch(self, request, school_uuid):
        membership = get_school_calendar_membership(request.user, school_uuid)
        serializer = SchoolCalendarInstructorPreferencesRequestSerializer(
            data=request.data,
        )
        serializer.is_valid(raise_exception=True)
        data = serializer.validated_data
        instructor = resolve_calendar_instructor_preferences_target(
            membership,
            data.get("instructorUuid"),
            for_update=True,
        )
        instructor.preferred_lesson_duration_minutes = data["preferredLessonDurationMinutes"]
        instructor.save(
            update_fields=[
                "preferred_lesson_duration_minutes",
                "updated_at",
            ],
        )
        response_serializer = SchoolCalendarInstructorPreferencesResponseSerializer(
            _build_instructor_preferences_payload(instructor),
        )
        return Response(response_serializer.data)


@extend_schema_view(
    patch=extend_schema(
        request=SchoolCalendarBookableSlotRescheduleSerializer,
        responses=SchoolCalendarBookableSlotSerializer,
    ),
    delete=extend_schema(responses={204: None}),
)
class SchoolCalendarBookableSlotDetailView(APIView):

    def patch(self, request, school_uuid, slot_uuid):
        membership = get_school_calendar_membership(request.user, school_uuid)
        serializer = SchoolCalendarBookableSlotRescheduleSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        slot = reschedule_bookable_lesson_slot(
            school=membership.school,
            membership=membership,
            slot_uuid=slot_uuid,
            starts_at=serializer.validated_data["startTime"],
            ends_at=serializer.validated_data["endTime"],
        )
        response_serializer = SchoolCalendarBookableSlotSerializer(slot)
        return Response(response_serializer.data)

    def delete(self, request, school_uuid, slot_uuid):
        membership = get_school_calendar_membership(request.user, school_uuid)
        slot = hide_bookable_lesson_slot(
            school=membership.school,
            membership=membership,
            slot_uuid=slot_uuid,
        )
        response_serializer = SchoolCalendarBookableSlotSerializer(slot)
        return Response(response_serializer.data)
